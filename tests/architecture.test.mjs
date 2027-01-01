import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkViolations, cyclicEdges, inventory, rustPaths, tsImports } from '../scripts/check-architecture.mjs';

const v = (rule, from, to) => ({ rule, from, to });
const child = (root, file, content) => {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, content);
};
function fixture(callback) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'galeata-architecture-'));
  try {
    child(root, 'src/api.ts', "export const api = import('@tauri-apps/api/core');");
    child(root, 'src/App.tsx', "import { api } from './api'; export const app = () => <div>{String(api)}</div>;");
    child(root, 'src/domain.ts', 'export interface Domain { id: string }');
    child(root, 'src-tauri/src/lib.rs', 'mod domain; mod store;');
    child(root, 'src-tauri/src/domain.rs', 'pub struct Request;');
    child(root, 'src-tauri/src/store.rs', 'pub struct Store;');
    child(root, 'src-tauri/crates/agent-protocol/src/lib.rs', 'pub struct Event;');
    const metadata = { packages: [
      { name: 'galeata', manifest_path: path.join(root, 'src-tauri/Cargo.toml'), dependencies: [
        { name: 'tauri', kind: null }, { name: 'galeata-agent-protocol', kind: null, path: path.join(root, 'src-tauri/crates/agent-protocol') },
        { name: 'tauri', rename: 'native_shell', kind: null },
      ] },
      { name: 'galeata-agent-protocol', manifest_path: path.join(root, 'src-tauri/crates/agent-protocol/Cargo.toml'), dependencies: [] },
    ] };
    callback(root, metadata);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

test('Oxc resolves syntax, not comments, quoted examples or JSX text', () => {
  const out = tsImports(`
    // import fake from '@tauri-apps/api';
    const example = "import wrong from 'elsewhere'";
    import type { A } from './types';
    import {type B} from './b';
    export { C } from './c';
    type Item = import('./d').Item;
    const e = import('./e'); const computed = import(name);
    const jsx = <div>import something</div>;
  `, 'fixture.tsx');
  assert.deepEqual(out, { imports: [
    { specifier: './b', kind: 'type' }, { specifier: './c', kind: 'runtime' },
    { specifier: './d', kind: 'type' }, { specifier: './e', kind: 'dynamic' },
    { specifier: './types', kind: 'type' },
  ], computed: 1 });
});
test('Rust nested use groups, aliases, qualified paths, and cfg(test)', () => {
  const actual = rustPaths(`
    /* use crate::fake; /* crate::another */ */
    use crate::{a::{B, C as D}, e};
    #[cfg(test)] mod tests { use crate::fake; }
    fn main() { crate::other::run(); super::shared::x(); let _ = r#"crate::lie"#; let _ = 'a'; }
  `);
  assert.deepEqual(actual, [['crate','a','B'], ['crate','a','C'], ['crate','e'], ['crate','other','run'], ['super','shared','x']]);
});
test('a legitimate new feature obeys both boundaries; graph is deterministic', () => fixture((root, metadata) => {
  child(root, 'src/feature.ts', "import type { Domain } from './domain'; export const feature = (d: Domain) => d.id;");
  const graph = inventory(root, { metadata });
  assert.deepEqual(graph, inventory(root, { metadata }));
  assert.deepEqual(graph.violations, []);
  assert.ok(graph.edges.some(e => e.from === 'src/feature.ts' && e.to === 'src/domain.ts' && e.kind === 'type'));
  assert.ok(graph.edges.some(e => e.graph === 'cargo' && e.to === 'cargo:src-tauri/crates/agent-protocol/Cargo.toml'));
  assert.equal(checkViolations(graph.violations, [], []).errors.length, 0);
}));
test('a newly cyclic relationship and direct native IPC from a component are blocked', () => fixture((root, metadata) => {
  child(root, 'src/components/Example.tsx', "import {app} from '../App'; import('@tauri-apps/api/core'); export const ex = app;");
  child(root, 'src/App.tsx', "import {ex} from './components/Example'; export const app = () => ex;");
  const graph = inventory(root, { metadata });
  const result = checkViolations(graph.violations, [], []);
  assert.deepEqual(result.errors.map(({type, ...row}) => { assert.equal(type, 'new-violation'); return row; }), [
    v('typescript-module-cycle', 'src/App.tsx', 'src/components/Example.tsx'),
    v('typescript-module-cycle', 'src/components/Example.tsx', 'src/App.tsx'),
    v('ui-ipc-adapter-only', 'src/components/Example.tsx', 'npm:@tauri-apps/api/core'),
  ]);
}));
test('a domain cannot import state or a renamed platform crate; provider cannot import app state', () => fixture((root, metadata) => {
  child(root, 'src-tauri/src/domain.rs', 'use crate::store::Store; use native_shell::AppHandle;');
  child(root, 'src-tauri/crates/agent-protocol/src/lib.rs', 'use galeata_lib::store::Store;');
  const actual = inventory(root, { metadata }).violations;
  assert.ok(actual.some(x => x.rule === 'domain-no-platform-provider' && x.to === 'src-tauri/src/store.rs'));
  assert.ok(actual.some(x => x.rule === 'domain-no-platform-provider' && x.to === 'crate:tauri'));
  assert.ok(actual.some(x => x.rule === 'provider-no-app-platform' && x.to === 'cargo:src-tauri/Cargo.toml'));
}));
test('existing cycle edge is scoped to the exact pair, and debt removal requires pruning', () => {
  const old = v('rust-module-cycle','a','b'), added = v('rust-module-cycle','b','a');
  const result = checkViolations([old, added], [old], []);
  assert.deepEqual(result.warnings, [{type:'inherited', ...old}]);
  assert.deepEqual(result.errors, [{type:'new-violation', ...added}]);
  assert.equal(checkViolations([old], [old], []).errors.length, 0);
  assert.equal(checkViolations([], [old], []).errors[0].type, 'obsolete-baseline');
  assert.equal(checkViolations([old, added], [old, added], [], '2027-01-01', [old]).errors[0].type, 'baseline-expansion');
  assert.deepEqual(cyclicEdges(['a','b','c'], [{from:'a',to:'b'},{from:'b',to:'a'},{from:'c',to:'b'}]), [{from:'a',to:'b'},{from:'b',to:'a'}]);
});
test('exception is exact, explicit, expiring, and cannot waive public/private separation', () => {
  const row = v('ui-ipc-adapter-only','src/foo.ts','npm:@tauri-apps/api/core');
  const approved = {...row, reason:'Narrow technical transition', reviewer:'maintainer', expiresAt:'2027-01-10'};
  assert.equal(checkViolations([row], [], [approved], '2027-01-01').errors.length, 0);
  assert.equal(checkViolations([row], [], [approved], '2027-01-11').errors[0].type, 'expired-or-invalid-exception');
  assert.throws(() => checkViolations([row], [], [{...approved, reviewer:''}], '2027-01-01'));
  const paid = v('public-commercial-dependency','src/foo.ts','npm:galeata-commercial');
  assert.equal(checkViolations([paid], [], [{...approved, ...paid}], '2027-01-01').errors[0].type, 'new-violation');
});
test('commercial dependency is caught in manifest, lock and literal frontend import', () => fixture((root, metadata) => {
  child(root, 'package.json', JSON.stringify({dependencies: {privateImpl: 'github:OlivierLB/Galeata-commercial'}}));
  child(root, 'package-lock.json', JSON.stringify({packages: {'node_modules/privateImpl': {resolved: 'https://github.com/OlivierLB/Galeata-commercial.git'}}}));
  child(root, 'src/secret.ts', "import 'galeata-commercial';");
  const actual = inventory(root, { metadata }).violations;
  for (const file of ['package.json', 'package-lock.json', 'src/secret.ts']) assert.ok(actual.some(x => x.from === file && x.rule.startsWith('public-commercial')));
}));
test('Rust root re-export points to symbol owner rather than creating a false facade cycle', () => fixture((root, metadata) => {
  child(root, 'src-tauri/src/lib.rs', 'mod domain; mod store; mod helper; pub use helper::Item;');
  child(root, 'src-tauri/src/helper.rs', 'pub struct Item;');
  child(root, 'src-tauri/src/store.rs', 'use crate::Item; pub struct Store;');
  const graph = inventory(root, { metadata });
  assert.ok(graph.edges.some(e => e.from === 'src-tauri/src/store.rs' && e.to === 'src-tauri/src/helper.rs'));
  assert.ok(!graph.edges.some(e => e.from === 'src-tauri/src/store.rs' && e.to === 'src-tauri/src/lib.rs'));
  assert.deepEqual(graph.violations, []);
}));
test('uncertain or malformed syntax cannot silently become an empty graph', () => {
  assert.throws(() => tsImports('import {', 'malformed.ts'), /parse/);
  assert.throws(() => rustPaths('fn broken() {'), /Unbalanced/);
  assert.throws(() => rustPaths('#[cfg(test)] mod tests {'), /Unclosed/);
  assert.throws(() => rustPaths('use crate::{foo;'), /Rust use/);
});
