import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { en, catalogues } from '../src/i18n/catalogues.ts';
const require = createRequire(import.meta.url);
const { babelParse, traverse } = require(path.join(path.dirname(require.resolve('playwright/package.json')), 'lib/transform/babelBundle.js'));
const root = path.resolve(import.meta.dirname, '..');
const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
// Brand names, language autonyms and executable examples are intentionally invariant.
const invariant = new Set(['English', 'Français', '· English / Français', 'MCP', 'Git', 'Codex', 'Claude Code', 'Galeata', 'GALEATA', 'python3']);
const errors = [];
for (const [locale, catalogue] of Object.entries(catalogues)) for (const [domain, messages] of Object.entries(en)) {
  const englishKeys = Object.keys(messages).sort(), actualKeys = Object.keys(catalogue[domain]).sort();
  if (JSON.stringify(englishKeys) !== JSON.stringify(actualKeys)) errors.push(`${locale}.${domain}: catalogue keys differ`);
  for (const [key, message] of Object.entries(messages)) {
    const params = text => [...new Set([...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map(m=>m[1]))].sort();
    if (!catalogue[domain][key]?.trim() || JSON.stringify(params(message)) !== JSON.stringify(params(catalogue[domain][key]))) errors.push(`${locale}.${domain}.${key}: missing text or mismatched parameters`);
  }
}
for (const file of files(path.join(root, 'src')).filter(file => /\.tsx?$/.test(file) && !file.includes('/i18n/'))) {
  const source = readFileSync(file, 'utf8');
  const ast = babelParse(source, file, true);
  const fail = (node, text) => errors.push(`${path.relative(root,file)}:${node.loc.start.line}: ${text}`);
  traverse(ast, {
    JSXText(p) {
      const text = p.node.value.replace(/\s+/g, ' ').trim();
      if (/[A-Za-zÀ-ÿ]/.test(text) && !invariant.has(text)) fail(p.node, `literal UI text: ${text}`);
    },
    StringLiteral(p) {
      const text = p.node.value;
      if (p.parent.type === 'JSXAttribute' && ['title','aria-label','alt','placeholder'].includes(p.parent.name.name) && /[A-Za-zÀ-ÿ]/.test(text) && !invariant.has(text)) fail(p.node, `literal UI attribute: ${text}`);
    },
    CallExpression(p) {
      if (!['t','messageReference','englishMessage'].includes(p.node.callee.name)) return;
      const [domain,key] = p.node.arguments;
      if (domain?.type === 'StringLiteral' && key?.type === 'StringLiteral' && !Object.hasOwn(en[domain.value] ?? {}, key.value)) fail(p.node, `unknown key: ${domain.value}.${key.value}`);
    },
  });
}
const native = JSON.parse(readFileSync(path.join(root,'src/i18n/errors.json'),'utf8'));
for (const [code, message] of Object.entries(native)) {
  for (const [locale, catalogue] of Object.entries(catalogues)) if (catalogue[message.domain]?.[message.key] !== message[locale]) errors.push(`${code}.${locale}: native and UI catalogues differ`);
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`UI translations checked: ${Object.keys(en).length} domains, ${Object.keys(catalogues).length} locales, ${Object.values(en).reduce((n,v)=>n+Object.keys(v).length,0)} messages; no literal JSX copy.`);
