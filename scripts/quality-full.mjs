import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Full local validation mirrors the existing Linux integration gates. Dependencies
// and browsers must already be installed; verification never installs silently.
const root = fileURLToPath(new URL('../', import.meta.url));
if (process.argv.includes('--help')) {
  console.log('Full Linux integration: first npm ci, npm ci --prefix services/crash-relay/cloudflare and install Python 3.11+, Playwright Chromium, Rust (fmt/clippy) and native Linux dependencies as in the repository CI.');
  console.log('npm run quality:fast is the frontend lint/type gate for everyday development.');
  process.exit(0);
}
if (process.argv.length !== 2 || process.platform !== 'linux') {
  throw new Error('Full native verification currently requires Linux. Use --help for prerequisites.');
}
const manifest = 'src-tauri/Cargo.toml';
const cargo = ['--locked', '--manifest-path', manifest];
const native = (name, seconds = '60') => ['timeout', seconds, 'xvfb-run', '-a', 'dbus-run-session', '--', 'cargo', 'test', ...cargo, '--lib', name, '--', '--ignored', '--test-threads=1'];
const commands = [
  ['npm', 'run', 'lint'],
  ['node', 'scripts/check-architecture.mjs'],
  ['python3', 'scripts/check-reviewed-dependencies.py'],
  ['npm', 'test'],
  ['npm', 'run', 'build'],
  ['npm', 'run', 'docs:check-translations'],
  ['python3', '-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_*.py', '-v'],
  ['npm', 'test', '--prefix', 'services/crash-relay/cloudflare'],
  ['npm', 'run', 'test:ui'],
  ['cargo', 'fmt', '--manifest-path', manifest, '--all', '--', '--check'],
  ['cargo', 'test', ...cargo, '--workspace'],
  native('native_mcp_socket'),
  native('native_terminal_flow'),
  native('native_automatic_mission_preserves_conversation_and_isolates_execution', '90'),
  ['cargo', 'clippy', ...cargo, '--workspace', '--all-targets', '--', '-D', 'warnings'],
  ['cargo', 'build', ...cargo, '--release', '--bins'],
  ['npm', 'run', 'package', '--', '--bundles', 'deb'],
  ['node', 'scripts/check-package.mjs'],
];
for (const [command, ...args] of commands) {
  console.log(`\n> ${[command, ...args].join(' ')}`);
  const started = performance.now();
  const result = spawnSync(command, args, { cwd: path.resolve(root), stdio: 'inherit', timeout: 30 * 60 * 1000 });
  console.log(`Completed in ${((performance.now() - started) / 1000).toFixed(2)}s`);
  if (result.error || result.signal || result.status !== 0) {
    console.error(`Quality gate failed: ${command} ${args.join(' ')} (${result.error?.message ?? result.signal ?? result.status})`);
    process.exit(result.status || 1);
  }
}
