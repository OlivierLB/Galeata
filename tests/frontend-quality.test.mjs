import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compareBaseline, inspectFrontend, ratchetBaseline } from '../scripts/check-frontend.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const baseline = findings => ({ schemaVersion: 1, sourceCommit: 'a'.repeat(40), findings });
const exception = item => ({ ...item, reason: 'Existing fixture', expires: '2027-03-31' });

function fixture(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'galeata-quality-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(path.join(dir, 'src'));
  symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: {
    strict: true, noEmit: true, module: 'ESNext', moduleResolution: 'Bundler', target: 'ES2022',
    jsx: 'react-jsx', skipLibCheck: true, types: [],
  }, include: ['src'] }));
  const write = code => writeFileSync(path.join(dir, 'src/example.tsx'), code);
  return { dir, write };
}

const broken = `import { useEffect, useState } from 'react';
export function Broken({ id }: { id: string }) {
  if (id) useState(0);
  useEffect(() => { console.log(id); }, []);
  return null;
}
async function operation() { return 1; }
export function badPromises() {
  operation();
  [1].forEach(async n => { await Promise.resolve(n); });
  return new Promise(async resolve => { resolve(1); });
}
export const invalid: string = 7;
`;
const corrected = `import { useEffect, useState } from 'react';
export function Broken({ id }: { id: string }) {
  const [value] = useState(0);
  useEffect(() => { console.log(id); }, [id]);
  return <span>{value}</span>;
}
async function operation() { return 1; }
export async function badPromises() {
  await operation();
  for (const n of [1]) await Promise.resolve(n);
  return new Promise(resolve => { resolve(1); });
}
export const invalid: string = '7';
`;

test('real lint and TypeScript compiler reject unsafe hooks/promises and types, then pass corrected code', t => {
  const { dir, write } = fixture(t);
  const checkType = () => spawnSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '--noEmit'], {
    cwd: dir, encoding: 'utf8', timeout: 30_000,
  });
  write(broken);
  const before = inspectFrontend(dir).diagnostics;
  for (const rule of ['rules-of-hooks', 'exhaustive-deps', 'no-async-promise-executor', 'no-floating-promises', 'no-misused-promises']) {
    assert(before.some(item => item.rule.includes(`(${rule})`)), `missing actual diagnostic ${rule}`);
  }
  assert.equal(compareBaseline(before, baseline([])).fresh.length, before.length);
  const rejected = checkType();
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stdout, /TS2322/);
  const inherited = baseline(before.map(exception));
  write('\n\n' + broken);
  const moved = inspectFrontend(dir).diagnostics;
  assert.equal(compareBaseline(moved, inherited, '2027-01-01').inherited.length, before.length);
  assert.equal(compareBaseline([...moved, moved[0]], inherited, '2027-01-01').fresh.length, 1);
  // Same actual faulty text in a different function of the existing file is new.
  write(broken + '\nexport function Additional() {\n  operation();\n}\n');
  const added = compareBaseline(inspectFrontend(dir).diagnostics, inherited, '2027-01-01');
  assert.equal(added.inherited.length, before.length);
  assert.equal(added.fresh.length, 1);
  assert.match(added.fresh[0].scope, /Additional/);
  assert.match(added.fresh[0].rule, /no-floating-promises/);
  assert.equal(compareBaseline(moved, inherited, '2027-04-01').expired.length, before.length);
  assert.throws(() => ratchetBaseline(baseline([]), inherited), /cannot be added/);
  assert.throws(() => ratchetBaseline(inherited, baseline(inherited.findings.map(item => ({ ...item, expires: '2028-01-01' })))), /cannot be added or broadened/);
  write(corrected);
  assert.deepEqual(inspectFrontend(dir).diagnostics, []);
  assert.equal(checkType().status, 0);
  assert.equal(compareBaseline([], inherited, '2027-01-01').resolved.length, before.length);
  assert.doesNotThrow(() => ratchetBaseline(inherited, baseline([])));
});

test('production suppression comments cannot hide lint or compiler diagnostics', t => {
  const { dir, write } = fixture(t);
  for (const comment of ['// oxlint-disable-next-line', '/* oxlint-disable */', '// @ts-ignore', '// @ts-nocheck', '// @ts-expect-error']) {
    write(`${comment}\n${broken}`);
    assert.throws(() => inspectFrontend(dir), /suppression is not allowed/);
  }
  write(broken.replace('  if (id) useState(0);', '  // eslint-disable-next-line react-hooks/rules-of-hooks\n  if (id) useState(0);'));
  assert(inspectFrontend(dir).diagnostics.some(item => item.rule.includes('(rules-of-hooks)')));
});
