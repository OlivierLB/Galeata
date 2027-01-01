#!/usr/bin/env python3
"""Deterministic, offline dependency review. Ecosystem solvers remain authoritative.

Run the default gate from any working directory. Generate a review candidate
with --inventory --source-commit <base SHA> into a separate temporary file;
inspect the diff before replacing the baseline. Reviews contain the exact rule,
subject, fingerprint, reviewer, rationale and UTC expires date. A review is
valid only before expires; protected PR review authenticates the actual human.
Use --advisories with a reviewed normalized scan; absence is never a clean scan.
"""

import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tomllib

VERSION = 1
DIRECT_GROUPS = ('dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies')
CARGO_GROUPS = ('dependencies', 'dev-dependencies', 'build-dependencies')
SKIP = {'.git', 'node_modules', 'target', 'dist', 'build', '.wrangler', '.venv', 'venv',
        '.cache', '__pycache__', 'coverage', 'test-results', 'playwright-report'}
PERMISSIVE = {'0BSD', 'MIT', 'MIT-0', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC',
              'Zlib', 'Unlicense', 'CC0-1.0', 'Unicode-3.0', 'Unicode-DFS-2016',
              'BlueOak-1.0.0', 'CDLA-Permissive-2.0', 'PSF-2.0', 'Python-2.0', 'BSL-1.0'}
REVIEWABLE = {'NEW_DIRECT', 'SOURCE_REVIEW', 'LICENSE_REVIEW', 'ADVISORY'}


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def finding(rule, subject, detail, evidence=None):
    return {'rule': rule, 'subject': subject, 'detail': detail,
            'fingerprint': digest(evidence if evidence is not None else detail)}


def read_json(path):
    def unique(pairs):
        result = {}
        for name, value in pairs:
            if name in result:
                raise ValueError(f'Duplicate JSON key in {path.name}: {name}')
            result[name] = value
        return result
    return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique)


def license_text(value):
    if not isinstance(value, str):
        return None
    value = ' '.join(value.split())
    return value if 0 < len(value) <= 256 else None


def permissive(license):
    if not license:
        return False
    # Deliberately conservative: ambiguous legacy expressions, exceptions, and
    # any unknown/copy-left alternative require review, not a legality verdict.
    terms = [v for v in re.split(r'\s+(?:AND|OR)\s+|[()/]', license) if v.strip()]
    return bool(terms) and all(v.strip() in PERMISSIVE for v in terms)


def cargo_version(version):
    # Cargo ignores build metadata for version matching. The repository currently
    # uses numeric release requirements; unsupported syntax must be reviewed.
    match = re.fullmatch(r'(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:\+[-.\w]+)?', version)
    if not match:
        return None
    return tuple(int(v or 0) for v in match.groups()), sum(v is not None for v in match.groups())


def cargo_matches(requirement, version):
    actual = cargo_version(version)
    if actual is None:
        return False
    v = actual[0]
    for spec in requirement.split(','):
        match = re.fullmatch(r'\s*(\^|~|>=|<=|>|<|=)?\s*([^\s]+)\s*', spec)
        if not match:
            return False
        op, text = match.groups()
        if text == '*':
            if op:
                return False
            continue
        if text.endswith('.*') and op is None:
            wanted = text[:-2].split('.')
            if len(wanted) > 2 or not all(n.isdigit() for n in wanted) or v[:len(wanted)] != tuple(map(int, wanted)):
                return False
            continue
        expected = cargo_version(text)
        if expected is None:
            return False
        lo, count = expected
        if op in ('>=', '<=', '>', '<', '='):
            valid = {'>=': v >= lo, '<=': v <= lo, '>': v > lo, '<': v < lo,
                     '=': v[:count] == lo[:count]}[op]
        else:
            if op == '~':
                index = 0 if count == 1 else 1
            else:
                index = next((i for i, n in enumerate(lo[:count]) if n != 0), count - 1)
            hi = lo[:index] + (lo[index] + 1,) + (0,) * (2-index)
            valid = lo <= v < hi
        if not valid:
            return False
    return True


def npm_matches(request, version):
    if not isinstance(request, str) or not isinstance(version, str):
        return False
    if request == '*' or request == version:
        return True
    if request.startswith(('^', '~')):
        return cargo_matches(request, version)
    if re.fullmatch(r'\d+(?:\.\d+)?', request):
        return cargo_matches(request + '.*', version)
    # The supported manifests use exact versions or simple ^/~ ranges.
    # npm ci is still the authoritative solver for peer/platform constraints.
    return False


def relevant_files(root):
    paths = []
    for directory, dirs, filenames in os.walk(root, followlinks=False):
        current = Path(directory)
        dirs[:] = sorted(d for d in dirs if d not in SKIP
                         and not (current.name == 'tests' and d == 'fixtures')
                         and not (current / d).is_symlink())
        for name in sorted(filenames):
            if name in ('package.json', 'package-lock.json', 'Cargo.toml', 'Cargo.lock') or re.fullmatch(r'requirements[-\w.]*\.txt', name):
                path = current / name
                if path.is_symlink():
                    raise ValueError(f'Symlinked dependency input: {path.relative_to(root)}')
                paths.append(path)
    return sorted(paths)


def inventory(root, baseline, cargo_metadata=None, python_licenses=None):
    direct, locked, inputs, issues = {}, {}, {}, []
    files = relevant_files(root)
    prev_locked = baseline.get('locked', {})
    cargo_licenses = {}
    if cargo_metadata:
        for item in read_json(cargo_metadata)['packages']:
            cargo_licenses[(item['name'], item['version'], item.get('source'))] = license_text(item.get('license'))
    pypi_licenses = {}
    if python_licenses:
        for item in read_json(python_licenses):
            pypi_licenses[(re.sub(r'[-_.]+', '-', item['name']).lower(), item['version'])] = (license_text(item.get('license')), item.get('licenseSource'))

    def rel(path):
        return path.relative_to(root).as_posix()

    def add_locked(key, value, evidence_license=None, evidence_source=None):
        if key in locked:
            issues.append(finding('LOCK_DRIFT', key, 'Duplicate locked identity'))
            return
        previous = prev_locked.get(key, {})
        identity = ('name', 'version', 'source', 'integrity')
        if evidence_source:
            value['license'], value['licenseSource'] = evidence_license, evidence_source
        elif all(previous.get(field) == value.get(field) for field in identity):
            value['license'], value['licenseSource'] = previous.get('license'), previous.get('licenseSource')
        else:
            value['license'], value['licenseSource'] = None, None
        value['licenseStatus'] = 'unknown' if value['license'] is None else ('permissive' if permissive(value['license']) else 'review')
        locked[key] = value

    for p in files:
        inputs[rel(p)] = hashlib.sha256(p.read_bytes()).hexdigest()
        if p.name == 'package-lock.json' and p.with_name('package.json') not in files:
            issues.append(finding('LOCK_DRIFT', rel(p), 'No matching package.json'))
        if p.name != 'package.json':
            continue
        scope = rel(p)
        manifest = read_json(p)
        lockpath = p.with_name('package-lock.json')
        if lockpath not in files:
            issues.append(finding('LOCK_DRIFT', scope, 'No matching package-lock.json'))
            continue
        lock = read_json(lockpath)
        if lock.get('lockfileVersion') != 3 or not isinstance(lock.get('packages'), dict) or '' not in lock['packages']:
            issues.append(finding('LOCK_DRIFT', scope, 'Expected npm lockfile v3 with root package'))
            continue
        packages = lock['packages']
        for field in ('name', 'version'):
            if manifest.get(field) != packages[''].get(field):
                issues.append(finding('LOCK_DRIFT', scope + ':' + field, 'Manifest and lock root differ'))
        for group in DIRECT_GROUPS:
            requested = manifest.get(group, {})
            if requested != packages[''].get(group, {}):
                issues.append(finding('LOCK_DRIFT', f'{scope}:{group}', 'Manifest and lock dependency declarations differ'))
            for name, request in sorted(requested.items()):
                key = f'npm:{scope}:{group}:{name}'
                loc = 'node_modules/' + name
                pkg = packages.get(loc, {})
                direct[key] = {'ecosystem': 'npm', 'scope': scope, 'name': name, 'kind': group,
                               'request': request, 'version': pkg.get('version'), 'resolvedName': pkg.get('name', name)}
                if not pkg and group != 'peerDependencies':
                    issues.append(finding('LOCK_DRIFT', key, 'Direct dependency absent from lock'))
                elif pkg and not npm_matches(request, pkg.get('version')):
                    issues.append(finding('LOCK_DRIFT', key, 'Direct locked version does not match the supported manifest requirement; run npm ci'))
        for name, request in sorted(manifest.get('overrides', {}).items()):
            key = f'npm:{scope}:overrides:{name}'
            # Current security overrides are exact top-level package pins. A
            # new nested override syntax needs explicit checker support.
            versions = {pkg.get('version') for loc, pkg in packages.items()
                        if loc.endswith('node_modules/' + name)}
            direct[key] = {'ecosystem': 'npm', 'scope': scope, 'name': name, 'kind': 'overrides',
                           'request': request, 'versions': sorted(v for v in versions if v)}
            if not isinstance(request, str) or not versions or any(v != request for v in versions):
                issues.append(finding('LOCK_DRIFT', key, 'Override must be exact and match every locked occurrence'))
        for path, pkg in sorted(packages.items()):
            if not path:
                continue
            key = f'npm:{scope}:{path}'
            if not path.startswith('node_modules/') or pkg.get('link') or not all(pkg.get(f) for f in ('version', 'resolved', 'integrity')):
                issues.append(finding('LOCK_DRIFT', key, 'Unsupported or unpinned npm lock entry'))
                continue
            name = pkg.get('name') or path.rsplit('node_modules/', 1)[-1]
            add_locked(key, {'ecosystem': 'npm', 'scope': scope, 'name': name, 'version': pkg['version'],
                             'source': pkg['resolved'], 'integrity': pkg['integrity'],
                             'developmentOnly': bool(pkg.get('dev')), 'dependencies': pkg.get('dependencies', {}),
                             'optionalDependencies': pkg.get('optionalDependencies', {}),
                             'peerDependencies': pkg.get('peerDependencies', {})}, license_text(pkg.get('license')), rel(lockpath))

    manifests = {p: tomllib.loads(p.read_text(encoding='utf-8')) for p in files if p.name == 'Cargo.toml'}
    cargo_locks = {p: tomllib.loads(p.read_text(encoding='utf-8')).get('package', []) for p in files if p.name == 'Cargo.lock'}
    for path, packages in sorted(cargo_locks.items()):
        scope = rel(path)
        for pkg in packages:
            source = pkg.get('source')
            if not source:  # workspace package; declarations checked below
                continue
            key = f'cargo:{scope}:{pkg["name"]}@{pkg["version"]}:{source}'
            if source.startswith('registry+') and not pkg.get('checksum'):
                issues.append(finding('LOCK_DRIFT', key, 'Registry package missing checksum'))
            meta_key = (pkg['name'], pkg['version'], source)
            add_locked(key, {'ecosystem': 'cargo', 'scope': scope, 'name': pkg['name'], 'version': pkg['version'],
                             'source': source, 'integrity': pkg.get('checksum'), 'dependencies': sorted(pkg.get('dependencies', []))}, cargo_licenses.get(meta_key),
                       'cargo metadata --locked' if meta_key in cargo_licenses else None)
    for path, manifest in sorted(manifests.items()):
        if 'package' not in manifest:
            # Virtual workspace manifest. Member manifests are checked separately.
            continue
        scope = rel(path)
        applicable = sorted((p for p in cargo_locks if p.parent == path.parent or p.parent in path.parents),
                            key=lambda p: len(p.parts), reverse=True)
        if not applicable:
            issues.append(finding('LOCK_DRIFT', scope, 'No enclosing Cargo.lock'))
            continue
        lockpath = applicable[0]
        packages = cargo_locks[lockpath]
        name, version = manifest['package'].get('name'), manifest['package'].get('version')
        if isinstance(version, dict) and version.get('workspace'):
            version = manifests.get(lockpath.with_name('Cargo.toml'), {}).get('workspace', {}).get('package', {}).get('version')
        owners = [p for p in packages if p['name'] == name and p['version'] == version and not p.get('source')]
        if len(owners) != 1:
            issues.append(finding('LOCK_DRIFT', scope, 'Workspace package missing or ambiguous in lock'))
            continue
        edges = owners[0].get('dependencies', [])
        containers = [('', manifest)] + [(f'target.{target}.', table) for target, table in sorted(manifest.get('target', {}).items())]
        for prefix, container in containers:
            for group in CARGO_GROUPS:
                for alias, req in sorted(container.get(group, {}).items()):
                    if isinstance(req, str):
                        req = {'version': req}
                    if req.get('workspace'):
                        inherited = manifests.get(lockpath.with_name('Cargo.toml'), {}).get('workspace', {}).get('dependencies', {}).get(alias, {})
                        req = {'version': inherited} if isinstance(inherited, str) else dict(inherited)
                    actual_name = req.get('package', alias)
                    versions = []
                    for entry in edges:
                        fields = entry.split(' ', 2)
                        if fields[0] != actual_name:
                            continue
                        matches = [p for p in packages if p['name'] == actual_name and (len(fields) == 1 or p['version'] == fields[1])]
                        versions.extend(p['version'] for p in matches if ('path' not in req or not p.get('source')) and
                                        ('version' not in req or cargo_matches(req['version'], p['version'])))
                    key = f'cargo:{scope}:{prefix}{group}:{alias}'
                    direct[key] = {'ecosystem': 'cargo', 'scope': scope, 'name': actual_name,
                                   'kind': prefix + group, 'request': req, 'versions': sorted(set(versions))}
                    if not versions:
                        issues.append(finding('LOCK_DRIFT', key, 'No matching locked direct dependency; run cargo metadata --locked'))

    for path in files:
        if not path.name.startswith('requirements'):
            continue
        scope = rel(path)
        for line in path.read_text(encoding='utf-8').splitlines():
            line = line.strip()
            if not line or line.startswith('#'):
                continue
            if line.startswith('--extra-index-url '):
                key = f'python:{scope}:index:{line.split(maxsplit=1)[1]}'
                direct[key] = {'ecosystem': 'python', 'scope': scope, 'name': line, 'kind': 'index', 'request': line}
                continue
            match = re.fullmatch(r'([A-Za-z0-9._-]+)==([A-Za-z0-9.+!_-]+)', line)
            if not match:
                issues.append(finding('LOCK_DRIFT', scope, 'Expected reviewed, exact Python requirements pin', line))
                continue
            name, version = match.groups()
            name = re.sub(r'[-_.]+', '-', name).lower()
            key = f'python:{scope}:{name}'
            # Full frozen requirements file; no separate source of direct roots.
            direct[key] = {'ecosystem': 'python', 'scope': scope, 'name': name, 'kind': 'full-lock', 'request': version}
            license, license_source = pypi_licenses.get((name, version), (None, None))
            add_locked(key, {'ecosystem': 'python', 'scope': scope, 'name': name, 'version': version,
                             'source': scope, 'integrity': None}, license, license_source)
    return {'schemaVersion': VERSION, 'inputs': inputs, 'direct': direct, 'locked': locked}, issues


def evaluate(current, baseline, reviews, advisories, today, issues):
    old_direct, old_locked = baseline['direct'], baseline['locked']
    for key, value in current['direct'].items():
        previous = old_direct.get(key)
        source_fields = ('path', 'git', 'registry', 'branch', 'tag', 'rev', 'package')
        switched = previous and (previous.get('name') != value.get('name') or
                                 previous.get('resolvedName') != value.get('resolvedName') or
                                 (value.get('kind') == 'overrides' and previous.get('request') != value.get('request')) or
                                 (isinstance(value.get('request'), dict) and any(previous.get('request', {}).get(f) != value['request'].get(f) for f in source_fields)))
        if previous is None or switched:
            issues.append(finding('NEW_DIRECT', key, 'New direct dependency, override, source change or full-lock Python entry needs review', value))
    old_identities = {}
    for value in old_locked.values():
        identity = tuple(value.get(f) for f in ('ecosystem', 'scope', 'name', 'version'))
        old_identities.setdefault(identity, []).append(value)
    for key, value in current['locked'].items():
        identity = tuple(value.get(f) for f in ('ecosystem', 'scope', 'name', 'version'))
        previous = old_identities.get(identity, [])
        if previous and not any(p.get('source') == value.get('source') and p.get('integrity') == value.get('integrity') for p in previous):
            issues.append(finding('LOCK_INTEGRITY', key, 'Source/integrity changed without version change', value))
        same = any(all(p.get(f) == value.get(f) for f in ('source', 'integrity', 'license')) for p in previous)
        if not same and ((value['ecosystem'] == 'npm' and not value['source'].startswith('https://registry.npmjs.org/')) or
                         (value['ecosystem'] == 'cargo' and value['source'] != 'registry+https://github.com/rust-lang/crates.io-index')):
            issues.append(finding('SOURCE_REVIEW', key, 'New dependency source outside the existing public registries', value))
        if not same and (not permissive(value.get('license')) or previous):
            issues.append(finding('LICENSE_REVIEW', key, f'New or changed license requires review: {value.get("license") or "unknown"}', value))
    if advisories is not None:
        if advisories.get('schemaVersion') != VERSION or not isinstance(advisories.get('advisories'), list):
            raise ValueError('Malformed advisory inventory')
        for adv in advisories['advisories']:
            for field in ('id', 'ecosystem', 'name', 'version', 'severity', 'source'):
                if not isinstance(adv.get(field), str) or not adv[field]:
                    raise ValueError(f'Advisory missing {field}')
            for key, value in current['locked'].items():
                if all(value.get(field) == adv[field] for field in ('ecosystem', 'name', 'version')) and (not adv.get('scope') or adv['scope'] == value['scope']):
                    detail = f'{adv["severity"]}: {adv["source"]}; reachability not established by lock match'
                    issues.append(finding('ADVISORY', f'{key}:{adv["id"]}', detail, {**adv, 'locked': value}))
    if reviews.get('schemaVersion') != VERSION or not isinstance(reviews.get('reviews'), list):
        raise ValueError('Malformed review file')
    allowed = set()
    for item in reviews['reviews']:
        subject = str(item.get('subject', ''))
        fields = {'rule', 'subject', 'fingerprint', 'reviewer', 'rationale', 'expires'}
        try:
            key = (item['rule'], item['subject'], item['fingerprint'])
            valid = (set(item) == fields and all(isinstance(item[f], str) and item[f].strip() for f in fields)
                     and item['rule'] in REVIEWABLE and re.fullmatch(r'[a-f0-9]{64}', item['fingerprint'])
                     and dt.date.fromisoformat(item['expires']) > today and key not in allowed)
        except (ValueError, KeyError, TypeError):
            valid = False
        if not valid:
            issues.append(finding('INVALID_REVIEW', subject, 'Malformed, duplicate, non-reviewable or expired review'))
        else:
            allowed.add(key)
    result, waived = [], []
    for issue in issues:
        key = (issue['rule'], issue['subject'], issue['fingerprint'])
        (waived if key in allowed else result).append(issue)
    return sorted(result, key=lambda x: (x['rule'], x['subject'])), sorted(waived, key=lambda x: (x['rule'], x['subject']))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--reviews', type=Path)
    parser.add_argument('--inventory', action='store_true', help='Print candidate inventory for explicit review; never edits baseline')
    parser.add_argument('--source-commit', default='', help='Commit identity for an inventory candidate')
    parser.add_argument('--cargo-metadata', type=Path, help='Exact cargo metadata --locked --format-version 1 JSON')
    parser.add_argument('--python-licenses', type=Path, help='Reviewed exact-version PyPI licenses JSON array')
    parser.add_argument('--advisories', type=Path, help='Normalized actual advisory results; absent means not evaluated')
    parser.add_argument('--today', type=dt.date.fromisoformat, default=dt.datetime.now(dt.timezone.utc).date(), help='UTC review date (fixtures)')
    parser.add_argument('--json', action='store_true', help='Machine-readable result')
    args = parser.parse_args()
    root = args.root.resolve()
    basepath = args.baseline or root / 'resources/dependency-hygiene-baseline.json'
    reviewpath = args.reviews or root / 'resources/dependency-hygiene-reviews.json'
    try:
        baseline = read_json(basepath) if basepath.exists() else {}
        if baseline and (baseline.get('schemaVersion') != VERSION or not all(isinstance(baseline.get(f), dict) for f in ('direct', 'locked', 'inputs')) or not re.fullmatch(r'[a-f0-9]{40}', baseline.get('sourceCommit', ''))):
            raise ValueError('Malformed baseline inventory')
        current, issues = inventory(root, baseline, args.cargo_metadata, args.python_licenses)
        if args.inventory:
            if issues:
                for issue in issues:
                    print(f'{issue["rule"]}: {issue["subject"]}: {issue["detail"]}', file=sys.stderr)
                return 1
            if not re.fullmatch(r'[a-f0-9]{40}', args.source_commit):
                raise ValueError('--source-commit must be a full Git SHA for inventory generation')
            current['sourceCommit'] = args.source_commit
            # One record per line keeps the review diff focused on actual entries.
            print('{')
            for i, (name, value) in enumerate(sorted(current.items())):
                comma = ',' if i + 1 < len(current) else ''
                if isinstance(value, dict):
                    print(f'  {json.dumps(name)}: {{')
                    for j, (key, record) in enumerate(sorted(value.items())):
                        sep = ',' if j + 1 < len(value) else ''
                        print(f'    {json.dumps(key)}: {json.dumps(record, sort_keys=True, ensure_ascii=False, separators=(",", ":"))}{sep}')
                    print('  }' + comma)
                else:
                    print(f'  {json.dumps(name)}: {json.dumps(value)}{comma}')
            print('}')
            return 0
        if not baseline:
            raise ValueError('Baseline is missing; generate and explicitly review an inventory first')
        reviews = read_json(reviewpath)
        advisory = read_json(args.advisories) if args.advisories else None
        violations, waived = evaluate(current, baseline, reviews, advisory, args.today, issues)
        summary = {'direct': len(current['direct']), 'locked': len(current['locked']),
                   'nonPermissiveOrUnknownLicenses': sum(not permissive(v.get('license')) for v in current['locked'].values()),
                   'unknownLicenses': sum(not v.get('license') for v in current['locked'].values()),
                   'advisories': 'input evaluated' if advisory is not None else 'not evaluated',
                   'violations': violations, 'reviewedExceptions': waived}
        if args.json:
            print(json.dumps(summary, sort_keys=True, indent=2))
        else:
            print(f'Dependency hygiene: {summary["direct"]} declarations, {summary["locked"]} locked external entries; '
                  f'{summary["nonPermissiveOrUnknownLicenses"]} license-review class ({summary["unknownLicenses"]} unknown); '
                  f'advisories {summary["advisories"]}.')
            for f in violations + waived:
                prefix = 'REVIEWED' if f in waived else 'FAIL'
                print(f'{prefix} {f["rule"]}: {f["subject"]}: {f["detail"]} [fingerprint {f["fingerprint"]}]')
        return 1 if violations else 0
    except (OSError, ValueError, TypeError, KeyError) as error:
        print(f'Dependency hygiene input error: {error}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
