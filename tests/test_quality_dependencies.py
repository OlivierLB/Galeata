import datetime as dt
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
POLICY = ROOT / 'scripts/check-dependency-hygiene.py'
GATE = ROOT / 'scripts/check-reviewed-dependencies.py'


class DependencyQualityGateTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.resources = self.root / 'resources'
        self.resources.mkdir()
        self.baseline = self.resources / 'dependency-hygiene-baseline.json'
        self.reviews = self.resources / 'dependency-hygiene-reviews.json'
        self.manifest = {'name': 'demo', 'version': '1.0.0', 'dependencies': {'safe': '1.0.0'}}
        self.lock = {'name': 'demo', 'version': '1.0.0', 'lockfileVersion': 3, 'packages': {
            '': dict(self.manifest), 'node_modules/safe': self.package('safe'),
        }}
        self.write_inputs()
        self.reviews.write_text(json.dumps({'schemaVersion': 1, 'reviews': []}))
        self.baseline.write_bytes(self.policy('--inventory', '--source-commit', 'a' * 40).stdout)
        self.old = self.baseline.read_bytes()
        self.git('init', '--quiet')
        self.git('add', '.')
        self.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--quiet', '-m', 'fixture')
        self.base = self.git('rev-parse', 'HEAD').stdout.decode().strip()

    @staticmethod
    def package(name):
        return {'version': '1.0.0', 'resolved': f'https://registry.npmjs.org/{name}/-/{name}-1.0.0.tgz',
                'integrity': f'sha512-fixture-{name}', 'license': 'MIT'}

    def write_inputs(self):
        self.lock['packages'][''] = dict(self.manifest)
        (self.root / 'package.json').write_text(json.dumps(self.manifest))
        (self.root / 'package-lock.json').write_text(json.dumps(self.lock))

    def git(self, *args):
        return subprocess.run(['git', *args], cwd=self.root, capture_output=True, check=True)

    def policy(self, *args):
        return subprocess.run([sys.executable, str(POLICY), '--root', str(self.root), *args], capture_output=True)

    def gate(self, *args):
        return subprocess.run([sys.executable, str(GATE), '--root', str(self.root), '--base', self.base, *args], capture_output=True)

    def test_candidate_cannot_self_approve_new_direct_dependency(self):
        self.assertEqual(self.gate().returncode, 0)
        self.manifest['dependencies']['new-tool'] = '1.0.0'
        self.lock['packages']['node_modules/new-tool'] = self.package('new-tool')
        self.write_inputs()
        result = self.policy('--json')
        self.assertEqual(result.returncode, 1)
        finding = json.loads(result.stdout)['violations'][0]
        self.assertEqual(finding['rule'], 'NEW_DIRECT')
        self.baseline.write_bytes(self.policy('--inventory', '--source-commit', self.base).stdout)
        self.assertEqual(self.policy().returncode, 0)  # Candidate alone would pass.
        blocked = self.gate()
        self.assertEqual(blocked.returncode, 1)
        self.assertIn(b'NEW_DIRECT', blocked.stdout)
        first_release = self.gate('--first-release')
        self.assertEqual(first_release.returncode, 1)
        self.assertIn(b'NEW_DIRECT', first_release.stdout)
        # Synthetic review only, not a claim about a real maintainer.
        review = {k: finding[k] for k in ('rule', 'subject', 'fingerprint')}
        review.update(reviewer='Fixture maintainer', rationale='Fixture exact identity and license reviewed',
                      expires=(dt.datetime.now(dt.timezone.utc).date() + dt.timedelta(days=30)).isoformat())
        self.reviews.write_text(json.dumps({'schemaVersion': 1, 'reviews': [review]}))
        accepted = self.gate()
        self.assertEqual(accepted.returncode, 0, accepted.stdout + accepted.stderr)
        self.assertIn(b'REVIEWED NEW_DIRECT', accepted.stdout)
        self.assertIn(b'Dependency inventory matches', accepted.stdout)

    def test_candidate_inventory_must_describe_the_exact_inputs(self):
        self.manifest['scripts'] = {'check': 'node --version'}
        self.write_inputs()
        failed = self.gate()
        self.assertEqual(failed.returncode, 1)
        self.assertIn(b'Candidate dependency inventory is stale', failed.stderr)
        self.baseline.write_bytes(self.policy('--inventory', '--source-commit', self.base).stdout)
        self.assertEqual(self.gate().returncode, 0)
        bad = json.loads(self.baseline.read_bytes())
        bad['sourceCommit'] = 'b' * 40
        self.baseline.write_text(json.dumps(bad))
        failed = self.gate()
        self.assertEqual(failed.returncode, 1)
        self.assertIn(b'actual PR base SHA', failed.stderr)


if __name__ == '__main__':
    unittest.main()
