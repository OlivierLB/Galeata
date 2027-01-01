#!/usr/bin/env python3
"""Run dependency hygiene against the immutable PR base and current inventory."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CHECKER = ROOT / 'scripts/check-dependency-hygiene.py'
BASELINE = 'resources/dependency-hygiene-baseline.json'


def run(command, root):
    result = subprocess.run(command, cwd=root, capture_output=True, timeout=120)
    if result.returncode:
        sys.stdout.buffer.write(result.stdout)
        sys.stderr.buffer.write(result.stderr)
        raise SystemExit(result.returncode)
    return result.stdout


def check(root, base, first_release=False):
    candidate = (root / BASELINE).read_bytes()
    source_commit = json.loads(candidate)['sourceCommit']
    checker = [sys.executable, str(CHECKER), '--root', str(root)]
    if base:
        if not re.fullmatch(r'[a-f0-9]{40}', base):
            raise ValueError('Expected an immutable 40-character base SHA')
        previous = run(['git', 'show', f'{base}:{BASELINE}'], root)
        with tempfile.TemporaryDirectory(prefix='galeata-dependency-base-') as temporary:
            base_file = Path(temporary) / 'baseline.json'
            base_file.write_bytes(previous)
            # Current review records are checked against the actual prior inventory.
            # Replacing the candidate baseline cannot silently approve its own additions.
            sys.stdout.buffer.write(run(checker + ['--baseline', str(base_file)], root))
        if candidate != previous and source_commit != base and not first_release:
            raise ValueError('Updated dependency inventory must name the actual PR base SHA')
    # Check the candidate too, and reconstruct its actual inventory independently
    # (including exact input hashes and locked identities). Existing reviewed
    # Cargo/Python license metadata is inherited by the policy script.
    sys.stdout.buffer.write(run(checker, root))
    regenerated = run(checker + ['--inventory', '--source-commit', source_commit], root)
    if regenerated != candidate:
        raise ValueError('Candidate dependency inventory is stale; generate and review the exact inventory')
    print('Dependency inventory matches all current manifest and lock inputs.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--base', help='Immutable PR base SHA (required on ordinary pull requests)')
    parser.add_argument('--first-release', action='store_true', help='First release to main; CI supplies the already-reviewed dependency bootstrap SHA')
    args = parser.parse_args()
    if args.first_release and not args.base:
        parser.error('--first-release requires a trusted --base SHA')
    try:
        check(args.root.resolve(), args.base, args.first_release)
    except (OSError, ValueError, KeyError, TypeError, subprocess.TimeoutExpired) as error:
        print(f'Dependency CI gate: {error}', file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
