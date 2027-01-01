#!/usr/bin/env node
// Static, deterministic repository boundaries. No dependency installation or code execution.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseSync } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = 'scripts/architecture/baseline.json';
const EXCEPTIONS = 'scripts/architecture/exceptions.json';
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const posix = p => p.split(path.sep).join('/');
const inside = (root, p) => { const rel = path.relative(root, p); return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };
const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const key = ({ rule, from, to }) => JSON.stringify([rule, from, to]);
const unique = (values, id) => [...new Map(values.map(v => [id(v), v])).values()].sort((a, b) => compare(id(a), id(b)));
// Keep the evidence reviewable in Git: one stable JSON record per line.
const json = value => '{\n' + Object.entries(value).map(([field, entries]) => `  ${JSON.stringify(field)}: ${Array.isArray(entries) ? '[\n' + entries.map(item => '    ' + JSON.stringify(item)).join(',\n') + '\n  ]' : JSON.stringify(entries)}`).join(',\n') + '\n}\n';

function filesBelow(directory, predicate) {
  if (!fs.existsSync(directory)) return [];
  const result = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => compare(a.name, b.name))) {
    const child = path.join(directory, entry.name);
    if (entry.isDirectory() && !['node_modules', 'target', '.git', 'dist'].includes(entry.name)) result.push(...filesBelow(child, predicate));
    else if (entry.isFile() && predicate(child)) result.push(child);
  }
  return result;
}

// Parse with Vite's existing Oxc AST, not prose/regex. Both runtime and type
// dependencies are inventoried; literal import() and re-exports are included.
export function tsImports(source, filename = 'fixture.ts') {
  const parsed = parseSync(filename, source);
  if (parsed.errors?.length) throw new Error(`Cannot parse ${filename}: ${parsed.errors[0].message}`);
  const imports = [];
  let computed = 0;
  function record(node, kind) {
    if (node?.type === 'Literal' && typeof node.value === 'string') imports.push({ specifier: node.value, kind });
    else if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) imports.push({ specifier: node.quasis[0].value.cooked, kind });
    else computed++;
  }
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    switch (node.type) {
      case 'ImportDeclaration':
        record(node.source, node.importKind === 'type' || (node.specifiers.length > 0 && node.specifiers.every(s => s.importKind === 'type')) ? 'type' : 'runtime');
        break;
      case 'ExportNamedDeclaration':
      case 'ExportAllDeclaration':
        if (node.source) record(node.source, node.exportKind === 'type' || (node.specifiers?.length > 0 && node.specifiers.every(s => s.exportKind === 'type')) ? 'type' : 'runtime');
        break;
      case 'ImportExpression':
        record(node.source, 'dynamic');
        break;
      case 'TSImportType':
        if (node.source || node.argument) record(node.source ?? node.argument, 'type');
        break;
      case 'TSImportEqualsDeclaration':
        if (node.moduleReference?.type === 'TSExternalModuleReference') record(node.moduleReference.expression, node.importKind === 'type' ? 'type' : 'runtime');
        break;
      case 'CallExpression':
        if (node.callee?.type === 'Identifier' && node.callee.name === 'require') record(node.arguments[0], 'require');
        break;
    }
    for (const value of Object.values(node)) if (value && typeof value === 'object') {
      if (Array.isArray(value)) value.forEach(walk); else walk(value);
    }
  }
  walk(parsed.program);
  return { imports: unique(imports, i => JSON.stringify(i)), computed };
}

// Narrow Rust lexical inventory: explicit use trees and qualified paths. Nested
// comments, quoted/raw strings, chars and cfg(test) inline modules are skipped.
// This is not rustc name resolution: aliases from use are represented by their
// actual import; macros and generated code require review.
export function rustTokens(source) {
  const tokens = [];
  let i = 0;
  while (i < source.length) {
    if (/\s/.test(source[i])) { i++; continue; }
    if (source.startsWith('//', i)) { const end = source.indexOf('\n', i + 2); i = end < 0 ? source.length : end; continue; }
    if (source.startsWith('/*', i)) {
      i += 2; let depth = 1;
      while (i < source.length && depth) {
        if (source.startsWith('/*', i)) { depth++; i += 2; }
        else if (source.startsWith('*/', i)) { depth--; i += 2; }
        else i++;
      }
      if (depth) throw new Error('Unclosed Rust block comment');
      continue;
    }
    const raw = /^(?:b|c)?r(#+)?"/.exec(source.slice(i, i + 300));
    if (raw) {
      const delimiter = '"' + (raw[1] ?? '');
      const end = source.indexOf(delimiter, i + raw[0].length);
      if (end < 0) throw new Error('Unclosed Rust raw string');
      i = end + delimiter.length; continue;
    }
    if (source[i] === '"' || ((source[i] === 'b' || source[i] === 'c') && source[i + 1] === '"')) {
      if (source[i] !== '"') i++;
      i++;
      while (i < source.length && source[i] !== '"') i += source[i] === '\\' ? 2 : 1;
      if (i >= source.length) throw new Error('Unclosed Rust string');
      i++; continue;
    }
    const character = /^(?:b)?'(?:\\(?:u\{[0-9a-fA-F_]+\}|x[0-9a-fA-F]{2}|[^\n])|[^'\\\r\n])'/u.exec(source.slice(i, i + 100));
    if (character) { i += character[0].length; continue; }
    const identifier = /^(?:r#)?[\p{ID_Start}_][\p{ID_Continue}]*/u.exec(source.slice(i));
    if (identifier) { tokens.push(identifier[0].replace(/^r#/, '')); i += identifier[0].length; continue; }
    if (source.startsWith('::', i)) { tokens.push('::'); i += 2; continue; }
    tokens.push(source[i++]);
  }
  return tokens;
}
const identifier = t => typeof t === 'string' && /^[\p{ID_Start}_][\p{ID_Continue}]*$/u.test(t);
function withoutInlineTests(tokens) {
  const result = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens.slice(i, i + 7).join(' ') === '# [ cfg ( test ) ]') {
      let j = i + 7;
      while (tokens[j] === '#') { // other outer attributes
        if (tokens[j + 1] !== '[') break;
        let depth = 1; j += 2;
        while (j < tokens.length && depth) { if (tokens[j] === '[') depth++; if (tokens[j] === ']') depth--; j++; }
      }
      if (tokens[j] === 'mod' && tokens[j + 2] === '{') {
        let depth = 1; j += 3;
        while (j < tokens.length && depth) { if (tokens[j] === '{') depth++; if (tokens[j] === '}') depth--; j++; }
        if (depth) throw new Error('Unclosed Rust cfg(test) module');
        i = j - 1; continue;
      }
      if (tokens[j] === 'mod' && tokens[j + 2] === ';') { i = j + 2; continue; }
    }
    result.push(tokens[i]);
  }
  return result;
}

function rustReferences(source, { excludeInlineTests = true } = {}) {
  const raw = rustTokens(source);
  const tokens = excludeInlineTests ? withoutInlineTests(raw) : raw;
  const result = [], bindings = new Map();
  let depth = 0;
  // `use a::{b::{self, C as D}, e, *};` expands to complete lexical paths.
  function trees(start, prefix = []) {
    let i = start;
    if (tokens[i] === '::') i++;
    if (tokens[i] === '{') {
      i++;
      while (i < tokens.length && tokens[i] !== '}') {
        const next = trees(i, prefix);
        if (next === i) throw new Error('Unsupported Rust use tree');
        i = next;
        if (tokens[i] === ',') i++;
        else if (tokens[i] !== '}') throw new Error('Malformed Rust use tree');
      }
      return i + 1;
    }
    if (!identifier(tokens[i]) && tokens[i] !== '*') return start;
    const parts = [...prefix, tokens[i++]];
    if (tokens[i] === '::') return trees(i + 1, parts);
    result.push(parts);
    const last = parts.at(-1);
    let name = last === 'self' ? parts.at(-2) : last;
    if (tokens[i] === 'as' && identifier(tokens[i + 1])) { name = tokens[i + 1]; i += 2; }
    if (depth === 0 && name && name !== '*' && name !== '_') bindings.set(name, last === 'self' ? parts.slice(0, -1) : parts);
    return i;
  }
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === '{') depth++;
    else if (tokens[i] === '}') { if (--depth < 0) throw new Error('Unbalanced Rust braces'); }
    if (tokens[i] === 'use' && tokens[i - 1] !== '::') {
      // `use` may also occur in precise lifetime captures `use<'a>`.
      if (tokens[i + 1] === '<') continue;
      const next = trees(i + 1);
      if (tokens[next] === ';') { i = next; continue; }
      throw new Error('Unsupported Rust use statement');
    }
    if (tokens[i] === 'extern' && tokens[i + 1] === 'crate' && identifier(tokens[i + 2])) {
      result.push([tokens[i + 2]]); i += 2; continue;
    }
    if (!identifier(tokens[i]) || tokens[i + 1] !== '::' || tokens[i - 1] === '::') continue;
    const parts = [tokens[i]];
    let j = i + 1;
    while (tokens[j] === '::' && identifier(tokens[j + 1])) { parts.push(tokens[j + 1]); j += 2; }
    if (parts.length > 1) result.push(parts);
    i = j - 1;
  }
  if (depth) throw new Error('Unbalanced Rust braces');
  return { paths: unique(result, JSON.stringify), bindings };
}
export function rustPaths(source, options) { return rustReferences(source, options).paths; }

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', timeout: 45_000, maxBuffer: 8 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`${command} failed: ${result.error?.message ?? result.stderr.trim()}`);
  return result.stdout;
}
function cargoMetadata(root) {
  return JSON.parse(run('cargo', ['metadata', '--offline', '--locked', '--no-deps', '--format-version', '1', '--manifest-path', 'src-tauri/Cargo.toml'], root));
}
const domainPackage = name => /^(?:galeata-)?(?:mission-domain|domain)$/.test(name);
const protocolPackage = name => /^(?:galeata-)?agent-protocol$/.test(name);
const commercial = value => typeof value === 'string' && /(?:^|[\/:@])galeata[-_]commercial(?:\.git)?(?:[\/#?@:]|$)/i.test(value);
const platform = name => /^(?:tauri(?:[-_].*)?|gtk(?:4|[-_].*)?|webkit2gtk(?:[-_].*)?|wry|rusqlite|keyring|portable[-_]pty|notify|nix|ureq|reqwest)$/.test(name);
const domainFile = file => /^src-tauri\/src\/(?:domain|mission_domain)(?:\.rs|\/)/.test(file);
const layerTarget = file => /^src-tauri\/src\/(?:lib|main|mcp|agents|agent_tools|terminal|workspace|git|store|check_runner|remote|opener|webview_recovery|sessions|chat_history|missions)(?:\.rs|\/)/.test(file);

function tsOwner(file) {
  if (file === 'src/api.ts') return 'ui-ipc-adapter';
  if (/^src\/(?:App|main)\.tsx$/.test(file)) return 'ui-composition';
  if (file.startsWith('src/components/')) return 'ui-components';
  if (file.startsWith('src/agents/')) return 'ui-agent-state';
  if (file.startsWith('src/i18n/')) return 'ui-localization';
  return 'ui-local-service';
}
function rustOwner(file, pkg) {
  if (protocolPackage(pkg)) return 'provider-protocol';
  if (domainPackage(pkg) || domainFile(file)) return 'pure-domain';
  if (/\/(?:lib|main)\.rs$/.test(file) && pkg === 'galeata') return 'legacy-application-composition';
  if (file.startsWith('src-tauri/src/bin/') || file === 'src-tauri/src/mcp.rs') return 'native-transport';
  if (/\/src\/(?:missions|agent_tools)\.rs$/.test(file)) return 'legacy-mission-orchestration';
  if (/\/src\/(?:store|chat_history|project_memory|atomic_file|model_metadata)\.rs$/.test(file)) return 'legacy-persistence';
  if (/\/src\/(?:agents|terminal|check_runner|sessions)\.rs$/.test(file)) return 'legacy-runtime';
  return 'native-adapter';
}
const modulesFor = (file, src) => {
  const parts = posix(path.relative(src, file)).replace(/\.rs$/, '').split('/');
  if (parts.at(-1) === 'mod' || (parts.length === 1 && parts[0] === 'lib')) parts.pop();
  return parts;
};
function resolveTS(root, from, specifier) {
  if (!specifier.startsWith('.')) return null;
  const base = path.resolve(root, path.dirname(from), specifier.replace(/[?#].*$/, ''));
  if (!inside(root, base)) return null;
  const candidates = [base, base.replace(/\.jsx?$/, '.ts'), base.replace(/\.jsx?$/, '.tsx'), ...['.ts', '.tsx', '.js', '.jsx', '.mts', '.cts', '.json', '.css'].map(x => base + x), ...['index.ts', 'index.tsx', 'index.js'].map(x => path.join(base, x))];
  return candidates.find(p => fs.existsSync(p) && fs.statSync(p).isFile()) ?? null;
}

// Compute SCCs and keep one stable identity per cyclic directed edge. A new
// cross-edge in an existing SCC or newly cyclic old edge therefore cannot hide.
export function cyclicEdges(nodes, edges) {
  const adj = new Map(nodes.map(n => [n, new Set()]));
  for (const e of edges) if (adj.has(e.from) && adj.has(e.to)) adj.get(e.from).add(e.to);
  let next = 0;
  const stack = [], active = new Set(), index = new Map(), low = new Map(), component = new Map();
  let group = 0;
  function visit(v) {
    index.set(v, next); low.set(v, next++); stack.push(v); active.add(v);
    for (const w of [...adj.get(v)].sort(compare)) {
      if (!index.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); }
      else if (active.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
    }
    if (low.get(v) === index.get(v)) {
      let member;
      do { member = stack.pop(); active.delete(member); component.set(member, group); } while (member !== v);
      group++;
    }
  }
  for (const node of [...adj.keys()].sort(compare)) if (!index.has(node)) visit(node);
  return edges.filter(e => adj.has(e.from) && adj.has(e.to) && component.get(e.from) === component.get(e.to));
}

export function inventory(root = ROOT, { metadata = cargoMetadata(root) } = {}) {
  const nodes = [], edges = [], issues = [], warnings = [];
  const node = (id, owner, language, scope = 'production') => nodes.push({ id, owner, language, scope });
  const edge = (from, to, kind, graph) => edges.push({ from, to, kind, graph });
  const issue = (rule, from, to) => issues.push({ rule, from, to });
  const rel = p => posix(path.relative(root, p));
  const tsFiles = filesBelow(path.join(root, 'src'), p => /\.(?:[cm]?ts|tsx|[cm]?js|jsx)$/.test(p));
  if (!tsFiles.length) throw new Error('Missing frontend sources');
  for (const file of tsFiles) {
    const id = rel(file);
    node(id, tsOwner(id), 'typescript');
    const parsed = tsImports(fs.readFileSync(file, 'utf8'), file);
    if (parsed.computed) warnings.push({ file: id, notice: `${parsed.computed} computed module import(s), not statically resolved` });
    for (const { specifier, kind } of parsed.imports) {
      const resolved = resolveTS(root, id, specifier);
      const to = resolved ? rel(resolved) : `npm:${specifier}`;
      edge(id, to, kind, 'typescript');
      if (specifier.startsWith('.') && !resolved) warnings.push({ file: id, notice: `Unresolved relative import ${specifier}` });
      if (specifier.startsWith('@tauri-apps/') && id !== 'src/api.ts') issue('ui-ipc-adapter-only', id, to);
      if (commercial(specifier) || (resolved && commercial(rel(resolved)))) issue('public-commercial-dependency', id, to);
    }
  }
  const packages = [...metadata.packages];
  const byName = new Map(packages.map(p => [p.name, p]));
  const packageId = p => `cargo:${p.manifest_path.replace(root + path.sep, '').split(path.sep).join('/')}`;
  for (const pkg of packages.sort((a, b) => compare(a.name, b.name))) {
    const pid = packageId(pkg), directory = path.dirname(pkg.manifest_path), src = path.join(directory, 'src');
    node(pid, rustOwner(rel(path.join(src, 'lib.rs')), pkg.name), 'cargo');
    const externals = new Map();
    for (const dep of pkg.dependencies) {
      const depPackage = byName.get(dep.name), depId = depPackage ? packageId(depPackage) : `crate:${dep.name}`;
      externals.set((dep.rename ?? dep.name).replaceAll('-', '_'), depId);
      edge(pid, depId, dep.kind ?? 'normal', 'cargo');
      if (commercial(dep.name) || commercial(dep.source) || commercial(dep.path) || (dep.path && !inside(root, dep.path))) issue('public-commercial-or-external-path', pid, depId);
      if ((protocolPackage(pkg.name) || domainPackage(pkg.name)) && ((depPackage && depPackage.name !== pkg.name && depPackage.name !== 'galeata-contracts') || platform(dep.name))) {
        issue(protocolPackage(pkg.name) ? 'provider-no-app-platform' : 'domain-no-platform-provider', pid, depId);
      }
    }
    for (const p of packages) externals.set(p.name.replaceAll('-', '_'), packageId(p));
    const rustFiles = filesBelow(directory, p => p.endsWith('.rs')).filter(p => !packages.some(other => other !== pkg && inside(path.dirname(other.manifest_path), p) && inside(directory, path.dirname(other.manifest_path))));
    const modules = new Map();
    for (const file of rustFiles) {
      if (!inside(src, file) || file.endsWith('_tests.rs') || /^bin\//.test(posix(path.relative(src, file))) || file === path.join(src, 'main.rs')) continue;
      modules.set(modulesFor(file, src).join('::'), rel(file));
    }
    const rootModule = modules.get('');
    const rootBindings = rootModule ? rustReferences(fs.readFileSync(path.join(root, rootModule), 'utf8')).bindings : new Map();
    for (const file of rustFiles) {
      const id = rel(file);
      const production = inside(src, file) && !file.endsWith('_tests.rs');
      node(id, rustOwner(id, pkg.name), 'rust', production ? 'production' : 'test/build/example');
      const partsHere = inside(src, file) ? modulesFor(file, src) : [];
      for (const parts of rustPaths(fs.readFileSync(file, 'utf8'), { excludeInlineTests: production })) {
        let to, kind = 'local';
        const head = parts[0];
        const explicit = ['crate', 'self', 'super'].includes(head);
        if (explicit) {
          const prefix = head === 'crate' ? [] : [...partsHere];
          let offset = 1;
          if (head === 'super') { prefix.pop(); while (parts[offset] === 'super') { prefix.pop(); offset++; } }
          let target = [...prefix, ...parts.slice(offset)];
          // Resolve explicit root use/re-export aliases to the module that owns
          // the symbol, instead of creating false facade cycles through lib.rs.
          if (target.length && !modules.has(target[0]) && rootBindings.has(target[0])) {
            const alias = rootBindings.get(target[0]);
            target = [...(alias[0] === 'crate' ? alias.slice(1) : alias), ...target.slice(1)];
            if (externals.has(target[0])) { to = externals.get(target[0]); kind = 'external'; }
          }
          if (!to) {
            while (target.length && !modules.has(target.join('::'))) target.pop();
            to = modules.get(target.join('::')) ?? rootModule;
          }
        } else if (externals.has(head)) { to = externals.get(head); kind = 'external'; }
        else if (id === rootModule && parts.length > 1 && modules.has(head)) to = modules.get(head);
        else if (['galeata_lib', 'galeata'].includes(head)) { to = byName.has('galeata') ? packageId(byName.get('galeata')) : `crate:${head}`; kind = 'external'; }
        else if (platform(head.replaceAll('_', '-')) || commercial(head)) { to = `crate:${head}`; kind = 'external'; }
        if (!to || to === id) continue;
        edge(id, to, kind, 'rust');
        if (!production) continue;
        const depName = [...byName.values()].find(p => packageId(p) === to)?.name;
        const nativeDependency = to.startsWith('crate:') ? to.slice('crate:'.length) : head;
        const isPlatform = platform(nativeDependency.replaceAll('_', '-'));
        if (commercial(head)) issue('public-commercial-dependency', id, to);
        if (protocolPackage(pkg.name) && kind === 'external' && ((depName && ![pkg.name, 'galeata-contracts'].includes(depName)) || isPlatform)) issue('provider-no-app-platform', id, to);
        if ((domainPackage(pkg.name) || domainFile(id)) && ((kind === 'external' && ((depName && ![pkg.name, 'galeata-contracts'].includes(depName)) || isPlatform)) || (kind === 'local' && layerTarget(to)))) issue('domain-no-platform-provider', id, to);
        if (id === 'src-tauri/src/bin/galeata-mcp.rs' && kind === 'external' && ['galeata', 'galeata_lib'].includes(head)) issue('mcp-transport-only', id, to);
      }
    }
  }
  for (const file of ['package.json', 'services/crash-relay/cloudflare/package.json']) {
    const absolute = path.join(root, file);
    if (!fs.existsSync(absolute)) continue;
    const pkg = readJson(absolute);
    for (const kind of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) for (const [name, specifier] of Object.entries(pkg[kind] ?? {})) {
      if (commercial(name) || commercial(specifier) || (specifier.startsWith('file:') && !inside(root, path.resolve(path.dirname(absolute), specifier.slice(5))))) issue('public-commercial-or-external-path', file, `npm:${name}`);
    }
    const lockFile = path.join(path.dirname(absolute), 'package-lock.json');
    if (fs.existsSync(lockFile)) for (const [name, data] of Object.entries(readJson(lockFile).packages ?? {})) {
      if (commercial(name) || commercial(data.resolved) || commercial(data.name)) issue('public-commercial-dependency', rel(lockFile), name);
    }
  }
  const sortedNodes = unique(nodes, n => n.id);
  const sortedEdges = unique(edges, e => JSON.stringify([e.graph, e.from, e.to, e.kind]));
  for (const [graph, language] of [['typescript', 'typescript'], ['rust', 'rust'], ['cargo', 'cargo']]) {
    const ids = sortedNodes.filter(n => n.language === language && n.scope === 'production').map(n => n.id);
    const localEdges = sortedEdges.filter(e => e.graph === graph && (graph !== 'cargo' || e.kind !== 'dev'));
    for (const e of cyclicEdges(ids, localEdges)) issue(`${graph}-module-cycle`, e.from, e.to);
  }
  const counts = sortedNodes.map(n => ({ id: n.id, fanIn: new Set(sortedEdges.filter(e => e.to === n.id).map(e => e.from)).size, fanOut: new Set(sortedEdges.filter(e => e.from === n.id).map(e => e.to)).size }));
  return { schemaVersion: 1, nodes: sortedNodes, edges: sortedEdges, degree: counts, warnings: unique(warnings, JSON.stringify), violations: unique(issues, key) };
}

function checkRows(rows, type) {
  if (!Array.isArray(rows)) throw new Error(`Invalid ${type}`);
  const seen = new Set();
  for (const row of rows) {
    const expected = type === 'baseline' ? ['from', 'rule', 'to'] : ['expiresAt', 'from', 'reason', 'reviewer', 'rule', 'to'];
    if (!row || Object.keys(row).sort().join() !== expected.join() || !expected.every(k => typeof row[k] === 'string' && row[k].trim())) throw new Error(`Invalid ${type} row`);
    if (seen.has(key(row))) throw new Error(`Duplicate ${type} row`);
    seen.add(key(row));
  }
}
export function checkViolations(violations, baseline, exceptions, day = new Date().toISOString().slice(0, 10), previousBaseline = null) {
  checkRows(baseline, 'baseline'); checkRows(exceptions, 'exception');
  const inherited = new Set(baseline.map(key));
  const exists = new Set(violations.map(key));
  const approved = new Set();
  const errors = [], warnings = [];
  if (previousBaseline !== null) {
    checkRows(previousBaseline, 'baseline');
    const old = new Set(previousBaseline.map(key));
    for (const row of baseline) if (!old.has(key(row))) errors.push({ type: 'baseline-expansion', ...row });
  }
  for (const row of exceptions) {
    const validDay = /^\d{4}-\d{2}-\d{2}$/.test(row.expiresAt) && !Number.isNaN(Date.parse(row.expiresAt)) && new Date(row.expiresAt).toISOString().slice(0, 10) === row.expiresAt;
    if (!validDay || row.expiresAt < day) errors.push({ type: 'expired-or-invalid-exception', ...row });
    else if (inherited.has(key(row))) errors.push({ type: 'duplicate-baseline-exception', ...row });
    else approved.add(key(row));
    if (!exists.has(key(row))) errors.push({ type: 'obsolete-exception', ...row });
  }
  for (const row of violations) {
    // The public/private repository gate is not an exception mechanism.
    if (row.rule.startsWith('public-commercial')) errors.push({ type: 'new-violation', ...row });
    else if (inherited.has(key(row))) warnings.push({ type: 'inherited', ...row });
    else if (approved.has(key(row))) warnings.push({ type: 'reviewed-exception', ...row });
    else errors.push({ type: 'new-violation', ...row });
  }
  // A ratchet must forget removed debt immediately; otherwise it can return.
  for (const row of baseline) if (!exists.has(key(row))) errors.push({ type: 'obsolete-baseline', ...row });
  return { errors, warnings };
}

function main() {
  const args = process.argv.slice(2);
  const allowed = new Set(['--report', '--base']);
  let report = false, base = null;
  for (let i = 0; i < args.length; i++) {
    if (!allowed.has(args[i])) throw new Error(`Unknown argument ${args[i]}`);
    if (args[i] === '--report') report = true;
    else { base = args[++i]; if (!base || base.startsWith('-')) throw new Error('Missing base reference'); }
  }
  const graph = inventory(ROOT);
  if (report) { process.stdout.write(json(graph)); return; }
  const baseline = readJson(path.join(ROOT, BASELINE));
  const exceptions = readJson(path.join(ROOT, EXCEPTIONS));
  const previous = base ? JSON.parse(run('git', ['show', `${base}:${BASELINE}`], ROOT)) : null;
  const { errors, warnings } = checkViolations(graph.violations, baseline, exceptions, undefined, previous);
  console.log(`Architecture: ${graph.nodes.length} nodes, ${graph.edges.length} edges, ${warnings.length} inherited/reviewed, ${errors.length} blocking findings`);
  for (const warning of graph.warnings) console.log(`NOTE ${warning.file}: ${warning.notice}`);
  for (const finding of errors) console.error(`${finding.type} ${finding.rule}: ${finding.from} -> ${finding.to}`);
  if (errors.length) process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(`Architecture inventory failed: ${error.message}`); process.exitCode = 1; }
}
