import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const targetIndex = args.indexOf('--target');
const requestedTarget = targetIndex >= 0 ? args[targetIndex + 1] : args.find(arg => arg.startsWith('--target='))?.split('=')[1];
const target = requestedTarget ?? (process.platform === 'darwin' && process.arch === 'arm64' ? 'aarch64-apple-darwin' : undefined);
if (process.platform === 'darwin' && target !== 'aarch64-apple-darwin') {
  throw new Error('This developer port supports native Apple Silicon only.');
}
if (target && !/^[a-z0-9_]+-[a-z0-9_-]+$/.test(target)) throw new Error('Invalid target');
const targetArgs = target ? ['--target', target] : [];
if (target && !requestedTarget) args.push(...targetArgs);

function run(program, args) {
  const result = spawnSync(program, args, { stdio: 'inherit' });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run('npm', ['run', 'build']);
run('cargo', [
  'build',
  '--locked',
  '--release',
  '--manifest-path',
  'src-tauri/Cargo.toml',
  '--features',
  'custom-protocol',
  '--bin',
  'galeata-mcp',
  ...targetArgs,
]);
copyFileSync(join('src-tauri/target', ...(target ? [target] : []), 'release/galeata-mcp'), 'src-tauri/resources/galeata-mcp');
chmodSync('src-tauri/resources/galeata-mcp', 0o755);
run('npm', ['exec', '--', 'tauri', 'build', ...args]);
