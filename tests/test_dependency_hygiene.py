import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts/check-dependency-hygiene.py'


class DependencyHygieneTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.manifest = {'name': 'demo', 'version': '1.0.0', 'dependencies': {'safe': '^1.0.0'}}
        self.lock = {'name': 'demo', 'version': '1.0.0', 'lockfileVersion': 3, 'packages': {
            '': json.loads(json.dumps(self.manifest)), 'node_modules/safe': self.package('1.0.0', 'MIT', 'safe'),
        }}
        self.baseline = self.root / 'baseline.json'
        self.reviews = self.root / 'reviews.json'
        self.write_json(self.reviews, {'schemaVersion': 1, 'reviews': []})
        self.write_fixture()
        self.baseline.write_text(self.run_cli('--inventory', '--source-commit', 'a' * 40).stdout)
        self.assertEqual(self.check().returncode, 0)

    @staticmethod
    def package(version, license, name):
        item = {'version': version, 'resolved': f'https://registry.npmjs.org/{name}/-/{name}-{version}.tgz',
                'integrity': f'sha512-test-{name}-{version}'}
        if license is not None:
            item['license'] = license
        return item

    def write_json(self, path, data):
        path.write_text(json.dumps(data))

    def write_fixture(self):
        self.write_json(self.root / 'package.json', self.manifest)
        self.write_json(self.root / 'package-lock.json', self.lock)

    def run_cli(self, *args):
        return subprocess.run([sys.executable, str(SCRIPT), '--root', str(self.root),
                               '--baseline', str(self.baseline), '--reviews', str(self.reviews),
                               '--today', '2027-01-01', *args], text=True, capture_output=True)

    def check(self, *args):
        return self.run_cli('--json', *args)

    def issues(self, result):
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        return json.loads(result.stdout)['violations']

    def add_direct(self, name, license):
        self.manifest['dependencies'][name] = '^1.0.0'
        self.lock['packages']['']["dependencies"] = dict(self.manifest['dependencies'])
        self.lock['packages']['node_modules/' + name] = self.package('1.0.0', license, name)
        self.write_fixture()

    def test_new_direct_rejected_even_permissive_and_exact_review_expires(self):
        self.add_direct('candidate', 'MIT')
        violations = self.issues(self.check())
        self.assertEqual([x['rule'] for x in violations], ['NEW_DIRECT'])
        finding = violations[0]
        review = {k: finding[k] for k in ('rule', 'subject', 'fingerprint')}
        review.update(reviewer='Maintainer fixture', rationale='Reviewed exact new dependency', expires='2027-02-01')
        self.write_json(self.reviews, {'schemaVersion': 1, 'reviews': [review]})
        self.assertEqual(self.check().returncode, 0)
        self.manifest['dependencies']['candidate'] = '^2.0.0'
        self.lock['packages']['']['dependencies'] = dict(self.manifest['dependencies'])
        self.lock['packages']['node_modules/candidate'] = self.package('2.0.0', 'MIT', 'candidate')
        self.write_fixture()
        self.assertIn('NEW_DIRECT', [x['rule'] for x in self.issues(self.check())])
        review['expires'] = '2027-01-01'
        self.write_json(self.reviews, {'schemaVersion': 1, 'reviews': [review]})
        self.assertIn('INVALID_REVIEW', [x['rule'] for x in self.issues(self.check())])

    def test_manifest_lock_drift_not_exceptionable(self):
        self.manifest['dependencies']['safe'] = '^2.0.0'
        self.write_fixture()
        violations = self.issues(self.check())
        self.assertIn('LOCK_DRIFT', [x['rule'] for x in violations])
        issue = next(x for x in violations if x['rule'] == 'LOCK_DRIFT')
        review = {k: issue[k] for k in ('rule', 'subject', 'fingerprint')}
        review.update(reviewer='Maintainer fixture', rationale='Cannot waive actual lock drift', expires='2027-02-01')
        self.write_json(self.reviews, {'schemaVersion': 1, 'reviews': [review]})
        self.assertEqual({x['rule'] for x in self.issues(self.check())}, {'LOCK_DRIFT', 'INVALID_REVIEW'})

    def test_agreeing_manifest_and_lock_root_still_need_a_matching_locked_version(self):
        self.manifest['dependencies']['safe'] = '^2.0.0'
        self.lock['packages']['']['dependencies'] = dict(self.manifest['dependencies'])
        self.write_fixture()
        self.assertIn('LOCK_DRIFT', [x['rule'] for x in self.issues(self.check())])

    def test_unreviewed_registry_and_override_are_not_implicitly_accepted(self):
        self.lock['packages']['node_modules/new'] = self.package('1.0.0', 'MIT', 'new')
        self.lock['packages']['node_modules/new']['resolved'] = 'https://other.example.test/new.tgz'
        self.manifest['overrides'] = {'safe': '1.0.0'}
        self.write_fixture()
        self.assertEqual({x['rule'] for x in self.issues(self.check())}, {'SOURCE_REVIEW', 'NEW_DIRECT'})
        self.manifest['overrides']['safe'] = '2.0.0'
        self.write_fixture()
        self.assertIn('LOCK_DRIFT', [x['rule'] for x in self.issues(self.check())])

    def test_unknown_and_copyleft_license_on_new_transitive(self):
        for name, license in [('unknown', None), ('copyleft', 'GPL-3.0-only')]:
            self.lock['packages']['node_modules/' + name] = self.package('1.0.0', license, name)
        self.write_fixture()
        violations = self.issues(self.check())
        self.assertEqual({x['rule'] for x in violations}, {'LICENSE_REVIEW'})
        self.assertEqual(len(violations), 2)

    def test_lock_integrity_tampering(self):
        self.lock['packages']['node_modules/safe']['integrity'] = 'sha512-other'
        self.write_fixture()
        self.assertIn('LOCK_INTEGRITY', [x['rule'] for x in self.issues(self.check())])

    def test_permissive_transitive_update_allowed(self):
        self.lock['packages']['node_modules/safe'] = self.package('1.0.1', 'MIT', 'safe')
        self.write_fixture()
        self.assertEqual(self.check().returncode, 0)

    def test_advisory_for_exact_locked_version_is_not_baseline_whitelisted(self):
        advisory = self.root / 'advisory.json'
        self.write_json(advisory, {'schemaVersion': 1, 'advisories': [
            {'id': 'GHSA-test-fixture', 'ecosystem': 'npm', 'name': 'safe', 'version': '1.0.0',
             'severity': 'high', 'source': 'https://example.test/fixture'},
            {'id': 'GHSA-other-fixture', 'ecosystem': 'npm', 'name': 'safe', 'version': '2.0.0',
             'severity': 'high', 'source': 'https://example.test/fixture'},
        ]})
        violations = self.issues(self.check('--advisories', str(advisory)))
        self.assertEqual([x['rule'] for x in violations], ['ADVISORY'])
        self.assertIn('GHSA-test-fixture', violations[0]['subject'])

    def test_cargo_manifest_version_drift(self):
        (self.root / 'Cargo.toml').write_text('[package]\nname="tool"\nversion="0.1.0"\n[dependencies]\nexample="2"\n')
        (self.root / 'Cargo.lock').write_text('version=4\n[[package]]\nname="tool"\nversion="0.1.0"\ndependencies=["example"]\n[[package]]\nname="example"\nversion="1.0.0"\nsource="registry+https://github.com/rust-lang/crates.io-index"\nchecksum="abc"\n')
        self.assertIn('LOCK_DRIFT', [x['rule'] for x in self.issues(self.check())])


if __name__ == '__main__':
    unittest.main()
