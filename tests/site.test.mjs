import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync, readdirSync, mkdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { JSDOM } from 'jsdom';
import { marked } from 'marked';

test('public site publishes five languages, safe stable releases, RSS and valid internal links', () => {
 const dir = mkdtempSync(join(tmpdir(),'galeata-site-'));
 try {
  const fixture = join(dir,'releases.json');
  writeFileSync(fixture,JSON.stringify([
   {tag_name:'v1.0',name:'Stable',body:'<script>alert(1)</script> & updates'},
   {tag_name:'secret',draft:true,body:'DRAFT-NOT-PUBLIC'},
   {tag_name:'preview',prerelease:true,body:'PREVIEW-NOT-STABLE'},
  ]));
  execFileSync(process.execPath,['scripts/build-site.mjs',fixture],{env:{...process.env,SITE_URL:'https://olivierlb.github.io/Galeata/',SITE_GOOGLE_VERIFICATION:'test"><script>bad</script>'}});
  const messages = JSON.parse(readFileSync('site/messages.json'));
  const base = 'https://olivierlb.github.io/Galeata/';
  for(const lang of ['en','fr','es','pt-BR','de']) {
   assert.deepEqual(Object.keys(messages[lang]),Object.keys(messages.en));
   const html = readFileSync(`site-dist/${lang}/index.html`,'utf8');
   assert.ok(html.includes(`lang="${lang}"`));
   assert.ok(html.includes('&lt;script&gt;'));
   assert.ok(!html.includes('DRAFT-NOT-PUBLIC'));
   assert.ok(!html.includes('PREVIEW-NOT-STABLE'));
   assert.equal(new JSDOM(html).window.document.querySelectorAll('script:not([type="application/ld+json"])').length,0);
   const descriptions = new Set();
   const titles = new Set();
   for(const file of ['index.html','claude.html','codex.html','project.html','facts.html',...readdirSync(`site-dist/${lang}/docs`).filter(f=>f.endsWith('.html')).map(f=>`docs/${f}`)]) {
    const doc = new JSDOM(readFileSync(`site-dist/${lang}/${file}`,'utf8')).window.document;
    assert.equal(doc.querySelectorAll('h1').length,1,`${lang}/${file}: one H1`);
    assert.equal(doc.querySelector('meta[name="google-site-verification"]').content,'test"><script>bad</script>');
    assert.equal(doc.querySelectorAll('script:not([type="application/ld+json"])').length,0);
    assert.ok(!titles.has(doc.title),`Duplicate title: ${doc.title}`); titles.add(doc.title);
    const description = doc.querySelector('meta[name="description"]').content;
    assert.ok(description.length>40); assert.ok(!descriptions.has(description),`Duplicate description: ${lang}/${file}`); descriptions.add(description);
    const canonical = doc.querySelector('link[rel="canonical"]').href;
    assert.equal(canonical,`${base}${lang}/${file.replace(/index\.html$/,'')}`);
    assert.equal(doc.querySelector('meta[property="og:url"]').content,canonical);
    for(const l of ['en','fr','es','pt-BR','de','x-default']) {
     assert.equal(doc.querySelector(`link[hreflang="${l}"]`).href,canonical.replace(`/${lang}/`,`/${l==='x-default'?'en':l}/`));
    }
    const markdownLink = doc.querySelector('link[type="text/markdown"]').href;
    const markdownPath = `site-dist/${lang}/${file.replace(/\.html$/,'.md')}`;
    assert.ok(existsSync(markdownPath));
    const text = readFileSync(markdownPath,'utf8');
    assert.ok(text.includes('# '));
    assert.equal(new JSDOM(marked.parse(text)).window.document.querySelectorAll('script').length,0);
    assert.equal(markdownLink,`${base}${lang}/${file.replace(/\.html$/,'.md')}`);
    assert.equal(doc.querySelector('link[rel="describedby"]').href,`${base}llms.txt`);
    const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
    assert.ok(graph.some(n=>n['@type']==='WebPage' && n.url===canonical));
    if(file==='index.html') assert.ok(graph.some(n=>n['@type']==='SoftwareApplication' && n.operatingSystem==='Linux x86_64' && !n.aggregateRating));
    for(const node of doc.querySelectorAll('a[href],img[src],link[href]')) {
     const target = new URL(node.getAttribute('href')||node.getAttribute('src'),`${base}${lang}/${file}`);
     if(!target.href.startsWith(base)) continue;
     const path = decodeURI(target.pathname.slice('/Galeata/'.length));
     assert.ok(existsSync(`site-dist/${path.endsWith('/')?path+'index.html':path}`),`${lang}/${file}: ${target.href}`);
    }
   }
  }
  for (const lang of ['en','fr','es','pt-BR','de']) {
   const index = readFileSync(`site-dist/${lang}/llms.txt`,'utf8');
   assert.ok(index.includes(`${base}${lang}/facts.md`));
   assert.ok(index.includes('PolyForm Shield'));
   const facts = readFileSync(`site-dist/${lang}/facts.md`,'utf8');
   assert.ok(facts.includes('Linux x86_64'));
   assert.ok(facts.includes('v1.0'));
   assert.ok(!facts.includes('secret'));
   for(const target of index.matchAll(/\]\((https:[^)]+)\)/g)) {
    if(target[1].startsWith(base)) assert.ok(existsSync('site-dist/'+target[1].slice(base.length)),target[1]);
   }
  }
  assert.ok(readFileSync('site-dist/llms.txt','utf8').includes(`${base}fr/llms.txt`));
  assert.ok(readFileSync('site-dist/releases.xml' ,'utf8').includes('&lt;script&gt;'));
  assert.ok(readFileSync('site-dist/sitemap.xml','utf8').includes('/de/</loc>'));
 } finally { rmSync(dir,{recursive:true,force:true}); }
});


test('documentation headings parse malformed HTML without crossing heading boundaries or creating executable markup', () => {
 const dir = mkdtempSync(join(tmpdir(),'galeata-site-headings-'));
 try {
  for(const path of ['site/messages.json','site/style.css','site/share.png','site/workspace.png','public/galeata-logo-night.svg']) {
   mkdirSync(dirname(join(dir,path)),{recursive:true}); cpSync(path,join(dir,path));
  }
  writeFileSync(join(dir,'site/releases.json'),'[]');
  const headings = [
   ['Café <em>ÉTÉ</em> &amp; 東京','café-été--東京'],
   ['Duplicate <strong>title</strong>','duplicate-title'],
   ['Duplicate <strong>title</strong>','duplicate-title-1'],
   ['Broken <script','broken-script'],
   ['Broken <img src=x onerror=alert(1)','broken-img-srcx-onerroralert1'],
   ['<span title="unterminated','span-titleunterminated'],
   ['Escaped &lt;script&gt; text','escaped-script-text'],
   ['<svg onload=alert(1)>bad</svg>Heading','heading'],
   ['</h2><script>alert(1)</script><h2>Retained text','retained-text'],
   ['[click](javascript:alert(1)) <img src=x onerror=alert(1)>','click-'],
   ['Use `<script` literally','use-script-literally'],
   ['After malformed input','after-malformed-input'],
  ];
  for(const lang of ['en','fr','es','pt-BR','de']) {
   mkdirSync(join(dir,'docs',lang),{recursive:true});
   writeFileSync(join(dir,'docs',lang,'README.md'),'# Security fixture\n\n'+headings.map(([text])=>'## '+text).join('\n\n'));
  }
  execFileSync(process.execPath,[resolve('scripts/build-site.mjs')],{cwd:dir});
  for(const lang of ['en','fr','es','pt-BR','de']) {
   const doc = new JSDOM(readFileSync(join(dir,'site-dist',lang,'docs/README.html'),'utf8')).window.document;
   const article = doc.querySelector('.documentation');
   const rendered = [...article.querySelectorAll('h2')];
   assert.deepEqual(rendered.map(h=>h.id),headings.map(([,id])=>id),lang);
   assert.equal(article.querySelectorAll('h1').length,1);
   assert.equal(article.querySelectorAll('script,svg,iframe,object').length,0);
   for(const node of article.querySelectorAll('*')) for(const attr of node.attributes) {
    assert.ok(!/^on/i.test(attr.name),`${lang}: ${attr.name}`);
    if(['href','src'].includes(attr.name)) assert.ok(!/^(javascript|vbscript|data):/i.test(attr.value),`${lang}: ${attr.value}`);
   }
   assert.equal(rendered[0].textContent,'Café ÉTÉ & 東京');
   assert.equal(rendered[0].querySelector('em').textContent,'ÉTÉ');
   assert.equal(rendered[3].textContent,'Broken <script');
   assert.equal(rendered[6].textContent,'Escaped <script> text');
   assert.equal(rendered[10].querySelector('code').textContent,'<script');
   assert.equal(rendered.at(-1).textContent,'After malformed input');
  }
 } finally { rmSync(dir,{recursive:true,force:true}); }
});
