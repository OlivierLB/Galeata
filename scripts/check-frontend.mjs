import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSync } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const config = path.join(root, 'scripts/frontend-lint-config.json');
const binary = path.join(root, 'node_modules/oxlint/bin/oxlint');
const baselinePath = 'resources/frontend-lint-baseline.json';
const initialBase = '3fc42eefe3324517e324fc062658cd3c3f981b5e';
const sourceExtension = /\.[cm]?[jt]sx?$/;
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const stable = value => JSON.stringify(value);
const hash = value => createHash('sha256').update(stable(value)).digest('hex');

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', timeout: 120_000, maxBuffer: 8 * 1024 * 1024 });
  if (result.error || result.signal || result.status === null) {
    throw new Error(`${command} did not complete: ${result.error?.message ?? result.signal}`);
  }
  return result;
}

function sourceFiles(directory, relative = 'src') {
  return readdirSync(path.join(directory, relative), { withFileTypes: true }).sort((a, b) => compare(a.name, b.name)).flatMap(entry => {
    const name = `${relative}/${entry.name}`;
    if (entry.isSymbolicLink()) throw new Error(`Unexpected source symlink: ${name}`);
    if (entry.isDirectory()) return sourceFiles(directory, name);
    return entry.isFile() && sourceExtension.test(entry.name) ? [name] : [];
  });
}

// A finding belongs to a named function/class/variable scope as well as the
// exact source spans. Moving unchanged lines inside the same scope is tolerated;
// copying identical faulty text to another named scope is a new finding.
function scopeAt(program, source, offset) {
  let best = [];
  const name = node => node?.name ?? (node?.start !== undefined ? source.slice(node.start, node.end) : '');
  function visit(node, scopes) {
    if (!node || typeof node !== 'object' || !node.type || offset < node.start || offset >= node.end) return;
    const id = (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ClassDeclaration') && node.id ? name(node.id)
      : node.type === 'VariableDeclarator' && ['ArrowFunctionExpression', 'FunctionExpression'].includes(node.init?.type) ? name(node.id)
      : node.type === 'MethodDefinition' ? name(node.key) : '';
    const next = id ? [...scopes, `${node.type}:${id}`] : scopes;
    if (next.length > best.length) best = next;
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) for (const item of child) visit(item, next);
      else visit(child, next);
    }
  }
  visit(program, []);
  return best.join('/') || 'module';
}

function finding(directory, diagnostic, files) {
  const { filename: raw, code, message, severity, labels } = diagnostic;
  const filename = path.relative(directory, path.resolve(directory, raw)).split(path.sep).join('/');
  if (!filename.startsWith('src/') || typeof code !== 'string' || typeof message !== 'string' ||
      severity !== 'error' || !Array.isArray(labels) || !labels.length) {
    throw new Error(`Unexpected lint result: ${stable(diagnostic)}`);
  }
  if (!files.has(filename)) {
    const source = readFileSync(path.join(directory, filename), 'utf8');
    files.set(filename, { source, lines: source.split(/\r?\n/), bytes: Buffer.from(source), program: parseSync(filename, source).program });
  }
  const { source, lines, bytes, program } = files.get(filename);
  const scope = span => scopeAt(program, source, bytes.subarray(0, span.offset).toString('utf8').length);
  const spans = labels.map(({ label, span }) => {
    const { offset, line, column, length } = span;
    if (![offset, line, column, length].every(Number.isInteger) || offset < 0 || offset >= bytes.length ||
        line < 1 || line > lines.length || column < 1 || length < 0) {
      throw new Error(`Unexpected diagnostic span: ${stable(span)}`);
    }
    return [scope(span), label ?? '', column, length, lines[line - 1]];
  }).sort((a, b) => compare(stable(a), stable(b)));
  return { file: filename, rule: code, message, line: labels[0].span.line, scope: scope(labels[0].span),
    fingerprint: hash([filename, code, message, spans]) };
}

export function inspectFrontend(directory = root) {
  const sources = sourceFiles(directory);
  if (!sources.length) throw new Error('No frontend sources to lint');
  for (const file of sources) {
    const parsed = parseSync(file, readFileSync(path.join(directory, file), 'utf8'));
    if (parsed.errors.length) throw new Error(`${file}: cannot parse source for lint`);
    // Existing ESLint comments are ignored by the configuration; new suppressions
    // must not bypass this gate or the separate strict compiler check.
    if (parsed.comments.some(comment => /(?:\boxlint-(?:disable|enable|ignore)[\w-]*\b|@ts-(?:ignore|nocheck|expect-error)\b)/.test(comment.value))) {
      throw new Error(`${file}: lint/type suppression is not allowed in production sources`);
    }
  }
  const result = run(process.execPath, [binary, '--config', config, '--disable-nested-config', '--no-ignore', '--format', 'json', 'src'], directory);
  if (result.status > 1 || result.stderr.trim()) throw new Error(`Oxlint failed: ${result.stderr || result.stdout}`);
  const report = JSON.parse(result.stdout);
  if (!Array.isArray(report.diagnostics) || report.number_of_rules !== 5 || report.number_of_files !== sources.length ||
      (result.status === 1 && !report.diagnostics.length)) {
    throw new Error(`Incomplete lint run: ${report.number_of_files}/${sources.length} files, ${report.number_of_rules} rules`);
  }
  const files = new Map();
  return { files: sources.length, diagnostics: report.diagnostics.map(item => finding(directory, item, files)).sort((a, b) => compare(a.file, b.file) || a.line - b.line || compare(a.fingerprint, b.fingerprint)), seconds: report.start_time };
}

export function validateBaseline(baseline) {
  if (baseline?.schemaVersion !== 1 || !/^[a-f0-9]{40}$/.test(baseline.sourceCommit) || !Array.isArray(baseline.findings)) {
    throw new Error('Invalid frontend lint baseline');
  }
  const keys = new Set();
  for (const item of baseline.findings) {
    if (!item.file?.startsWith('src/') || typeof item.rule !== 'string' || typeof item.message !== 'string' || typeof item.scope !== 'string' || !item.scope ||
        !Number.isInteger(item.line) || item.line < 1 || !/^[a-f0-9]{64}$/.test(item.fingerprint) ||
        typeof item.reason !== 'string' || !item.reason.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(item.expires) ||
        !Number.isFinite(Date.parse(item.expires)) || new Date(item.expires).toISOString().slice(0, 10) !== item.expires || keys.has(item.fingerprint)) {
      throw new Error(`Invalid/duplicate frontend lint exception: ${stable(item)}`);
    }
    keys.add(item.fingerprint);
  }
  return baseline;
}

export function compareBaseline(diagnostics, baseline, today = new Date().toISOString().slice(0, 10)) {
  validateBaseline(baseline);
  const remaining = new Map(baseline.findings.map(item => [item.fingerprint, item]));
  const fresh = [], inherited = [], expired = [];
  for (const item of diagnostics) {
    const known = remaining.get(item.fingerprint);
    if (!known || known.file !== item.file || known.rule !== item.rule || known.message !== item.message || known.scope !== item.scope) fresh.push(item);
    else {
      remaining.delete(item.fingerprint);
      if (known.expires < today) expired.push(item); else inherited.push(item);
    }
  }
  return { fresh, inherited, expired, resolved: [...remaining.values()] };
}

export function ratchetBaseline(previous, next) {
  validateBaseline(previous); validateBaseline(next);
  if (previous.sourceCommit !== next.sourceCommit) throw new Error('Frontend lint baseline source commit changed');
  const known = new Map(previous.findings.map(item => [item.fingerprint, item]));
  for (const item of next.findings) {
    const prior = known.get(item.fingerprint);
    if (!prior || stable({ ...item, line: prior?.line }) !== stable(prior)) {
      throw new Error(`Frontend lint exception cannot be added or broadened: ${item.file}:${item.line} ${item.rule}`);
    }
  }
}

function checkBase(sha, baseline) {
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Expected base commit SHA');
  const base = run('git', ['cat-file', '-e', `${sha}^{commit}`], root);
  if (base.status !== 0) throw new Error('Base commit unavailable; fetch it before checking lint');
  const previous = run('git', ['show', `${sha}:${baselinePath}`], root);
  if (previous.status === 0) ratchetBaseline(JSON.parse(previous.stdout), baseline);
  else {
    // Only the pinned parent of the initial #181 PR may introduce this baseline.
    // The first release to main compares with the already-integrated baseline commit.
    const tree = run('git', ['ls-tree', '--name-only', sha, '--', baselinePath], root);
    if (tree.status !== 0 || tree.stdout.trim() || sha !== initialBase ||
        run('git', ['diff', '--quiet', sha, '--', 'src'], root).status !== 0) {
      throw new Error('Cannot read frontend lint base baseline');
    }
    console.log('Initial frontend lint baseline; exact findings and unchanged source are required.');
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--base')) throw new Error('Usage: node scripts/check-frontend.mjs [--base SHA]');
  const baseline = validateBaseline(JSON.parse(readFileSync(path.join(root, baselinePath), 'utf8')));
  if (args.length) checkBase(args[1], baseline);
  const report = inspectFrontend();
  const result = compareBaseline(report.diagnostics, baseline);
  for (const [label, items] of [['NEW', result.fresh], ['EXPIRED', result.expired], ['REMOVE RESOLVED', result.resolved]]) {
    for (const item of items) console.error(`${label} ${item.file}:${item.line} ${item.rule}: ${item.message}`);
  }
  console.log(`Frontend lint: ${report.files} files, ${result.inherited.length} existing findings, ${result.fresh.length} new, ${result.expired.length} expired, ${result.resolved.length} resolved; ${report.seconds.toFixed(3)}s Oxlint.`);
  if (result.fresh.length || result.expired.length || result.resolved.length) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
