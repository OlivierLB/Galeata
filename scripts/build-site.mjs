// Static HTML publication from repository documentation and GitHub releases.
import { mkdir, readFile, writeFile, cp, readdir, rm } from 'node:fs/promises';
import { posix } from 'node:path';
import { marked } from 'marked';
import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';
const purify = createDOMPurify(new JSDOM('').window);
const messages = JSON.parse(await readFile('site/messages.json', 'utf8'));
const locales = Object.keys(messages);
const siteUrl = new URL(process.env.SITE_URL || 'https://olivierlb.github.io/Galeata/');
if (!siteUrl.pathname.endsWith('/')) siteUrl.pathname += '/';
const base = siteUrl.href;
const repo = 'https://github.com/OlivierLB/Galeata';
const out = 'site-dist';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const verification = process.env.SITE_GOOGLE_VERIFICATION ? `<meta name="google-site-verification" content="${esc(process.env.SITE_GOOGLE_VERIFICATION)}">` : '';
const releases = JSON.parse(await readFile(process.argv[2] || 'site/releases.json', 'utf8'))
 .filter(r => !r.draft && !r.prerelease)
 .sort((a,b) => String(b.published_at || '').localeCompare(String(a.published_at || '')));
const pages = [];
const canonical = path => base + path.replace(/index\.html$/, '');
const jsonLd = value => JSON.stringify(value).replace(/</g, '\\u003c');
const socialLocales = {en:'en_US',fr:'fr_FR',es:'es_ES','pt-BR':'pt_BR',de:'de_DE'};
// Text exports use exactly the visible page body; no separate claims for crawlers.
function markdown(body, path) {
 const walk = node => {
  if(node.nodeType === 3) return node.textContent;
  const text = [...node.childNodes].map(walk).join('');
  const tag = node.nodeName.toLowerCase();
  if(/^h[1-6]$/.test(tag)) return `\n\n${'#'.repeat(Number(tag[1]))} ${text}\n\n`;
  if(tag==='a') return `[${text}](${new URL(node.getAttribute('href'),canonical(path)).href})`;
  if(tag==='pre') return `\n\n\`\`\`\n${node.textContent}\n\`\`\`\n\n`;
  if(tag==='li') return `\n- ${text.trim()}\n`;
  if(tag==='tr') return `\n${text}\n`;
  if(tag==='td'||tag==='th') return `${text} | `;
  if(['p','section','article','ol','ul'].includes(tag)) return `\n\n${text}\n\n`;
  return text;
 };
 return walk(JSDOM.fragment(body)).replace(/\n{3,}/g,'\n\n').trim()+'\n';
}
await rm(out, {recursive:true, force:true});
await mkdir(`${out}/assets`, {recursive:true});
await cp('public/galeata-logo-night.svg', `${out}/assets/logo.svg`);
await cp('site/style.css', `${out}/assets/style.css`);
await cp('site/share.png', `${out}/assets/share.png`);
await cp('site/workspace.png', `${out}/assets/workspace.png`);
const docFiles = new Set((await Promise.all(locales.map(async l => (await readdir(`docs/${l}`)).filter(f=>f.endsWith('.md')).map(f=>`docs/${l}/${f}`)))).flat());
async function page(path, lang, title, body, summary) {
 const t = messages[lang]; pages.push(path);
 const textPath = path.replace(/\.html$/,'.md');
 const content = JSDOM.fragment(body);
 const prose = [...content.querySelectorAll('p')].filter(p=>p.querySelectorAll('a').length<3).map(p=>p.textContent.trim()).find(p=>p.length>65) || t.description;
 const description = (summary || (path.includes('/docs/') ? title + ': ' : '') + prose).replace(/\s+/g,' ').slice(0,200);
 const localized = l => canonical(path.replace(lang+'/',l+'/'));
 const home = path === `${lang}/index.html`;
 const structured = {'@context':'https://schema.org','@graph':[
  {'@type':'WebPage','@id':canonical(path),url:canonical(path),name:title,description,inLanguage:lang,isPartOf:{'@id':base+'#website'}},
  ...(!home ? [{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Galeata',item:canonical(`${lang}/index.html`)},{'@type':'ListItem',position:2,name:title,item:canonical(path)}]}] : []),
  ...(home ? [{'@type':'WebSite','@id':base+'#website',name:'Galeata',url:base,inLanguage:locales},{'@type':'SoftwareApplication','@id':base+'#software',sameAs:repo,name:'Galeata',url:canonical(path),description:t.description,operatingSystem:'Linux x86_64',applicationCategory:'DeveloperApplication',license:repo+'/blob/main/LICENSE',downloadUrl:repo+'/releases/latest',image:base+'assets/workspace.png',inLanguage:locales}] : [])
 ]};
 const related = `<nav class="related"><a href="${base}${lang}/facts.html">${esc(t.facts)}</a> · <a href="${canonical(`${lang}/index.html`)}">Galeata</a> · <a href="${base}${lang}/docs/README.html">${esc(t.docs)}</a> · <a href="${base}${lang}/docs/installation.html">${esc(t.install)}</a>${['claude','codex','project'].map(k=>` · <a href="${base}${lang}/${k}.html">${esc(t[k])}</a>`).join('')}</nav>`;
 await mkdir(`${out}/${path.split('/').slice(0,-1).join('/')}`, {recursive:true});
 await writeFile(`${out}/${textPath}`,markdown(body,path));
 await writeFile(`${out}/${path}`, `<!doctype html><html lang="${lang}"><head>${verification}<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Galeata</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${canonical(path)}">${locales.map(l=>`<link rel="alternate" hreflang="${l}" href="${localized(l)}">`).join('')}<link rel="alternate" hreflang="x-default" href="${localized('en')}"><script type="application/ld+json">${jsonLd(structured)}</script><link rel="alternate" type="text/markdown" href="${base}${textPath}"><link rel="describedby" href="${base}llms.txt"><meta property="og:site_name" content="Galeata"><meta property="og:locale" content="${socialLocales[lang]}">${locales.filter(l=>l!==lang).map(l=>`<meta property="og:locale:alternate" content="${socialLocales[l]}">`).join('')}<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical(path)}"><meta property="og:type" content="website"><meta property="og:image" content="${base}assets/share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${base}assets/share.png"><link rel="stylesheet" href="${base}assets/style.css"><link rel="alternate" type="application/rss+xml" title="Galeata" href="${base}releases.xml"></head><body><header><a href="${base}${lang}/"><img src="${base}assets/logo.svg" alt="Galeata" width="160" height="48"></a><nav>${locales.map(l=>`<a lang="${l}" href="${localized(l)}">${l}</a>`).join(' ')}</nav></header><main>${home?'':related}${body}${related}</main><footer><a href="${base}${textPath}">${esc(t.markdown)}</a> · <a href="${base}llms.txt">llms.txt</a><p>${esc(t.license)}</p><a href="${repo}">GitHub</a> · <a href="${base}releases.xml">${esc(t.follow)}</a></footer></body></html>`);
}
for (const lang of locales) {
 const t = messages[lang];
 await page(`${lang}/index.html`,lang,t.headline,`<section class="hero"><p>${esc(t.platform)}</p><h1>${esc(t.headline)}</h1><p class="lead">${esc(t.description)}</p><a class="button" href="${repo}/releases/latest">${esc(t.install)}</a> <a href="${base}${lang}/docs/README.html">${esc(t.docs)}</a><p>${esc(t.command)}</p><pre><code>curl -fsSL https://raw.githubusercontent.com/OlivierLB/Galeata/main/install.sh | sh</code></pre><img class="workspace" src="${base}assets/workspace.png" alt="${esc(t.description)}" width="1440" height="950"></section><section class="cards">${['claude','codex','project'].map(k=>`<article><h2><a href="${base}${lang}/${k}.html">${esc(t[k])}</a></h2><p>${esc(t[k+'Detail'])}</p></article>`).join('')}</section><section><h2>${esc(t.news)}</h2><p>${esc(t.releaseSource)}</p>${releases.map(r=>`<article><h3><a href="${repo}/releases/tag/${encodeURIComponent(r.tag_name)}">${esc(r.name||r.tag_name)}</a></h3><pre class="release">${esc(r.body)}</pre></article>`).join('')}<a href="${repo}/releases">GitHub Releases</a></section>`);
 for(const key of ['claude','codex','project']) await page(`${lang}/${key}.html`,lang,t[key],`<h1>${esc(t[key])}</h1><p class="lead">${esc(t[key+'Detail'])}</p><ol><li>${esc(t[key+'Start'])}</li><li>${esc(t[key+'Review'])}</li></ol><h2>${esc(t.requirements)}</h2><p>${esc(t.requirementsDetail)}</p><a class="button" href="${base}${lang}/docs/${key==='project'?'git':'tool-configuration'}.html">${esc(t.docs)}</a>`, t[key+'Detail']);
 const facts = `<h1>${esc(t.facts)}</h1><p>${esc(t.description)}</p><section><h2 id="what">${esc(t.whatQuestion)}</h2><p>${esc(t.whatAnswer)}</p><h2 id="systems">${esc(t.osQuestion)}</h2><p>${esc(t.platform)}</p><h2 id="agents">${esc(t.agentsQuestion)}</h2><p>${esc(t.requirementsDetail)}</p><h2 id="license">${esc(t.licenseQuestion)}</h2><p>${esc(t.license)}</p><a href="${repo}/blob/main/LICENSE">PolyForm Shield 1.0.0</a><h2 id="privacy">${esc(t.privacyQuestion)}</h2><p>${esc(t.privacyAnswer)}</p><a href="${base}${lang}/docs/privacy.html">${esc(t.docs)} · privacy.md</a> · <a href="${base}${lang}/docs/validation.html">${esc(t.docs)} · validation.md</a></section>${releases[0]?`<section><h2>${esc(t.latestStable)}</h2><p><a href="${repo}/releases/tag/${encodeURIComponent(releases[0].tag_name)}">${esc(releases[0].tag_name)}</a></p></section>`:''}`;
 await page(`${lang}/facts.html`,lang,t.facts,facts, t.description+' '+t.platform);
 for(const file of (await readdir(`docs/${lang}`)).filter(f=>f.endsWith('.md'))) {
  const md = await readFile(`docs/${lang}/${file}`,'utf8');
  const renderer = new marked.Renderer();
  renderer.html = ({text}) => text;
  renderer.link = ({href,text}) => {
   if (/^(javascript|data|vbscript):/i.test(href)) return esc(text);
   let target = href;
   if (!/^(https?:|mailto:|#)/i.test(href)) {
    const [path, anchor=''] = href.split(/(?=#)/);
    const resolved = posix.normalize(posix.join('docs',lang,decodeURI(path)));
    target = docFiles.has(resolved) ? base + resolved.replace(/^docs\/([^/]+)\//,'$1/docs/').replace(/\.md$/,'.html') + anchor : `${repo}/blob/main/${resolved}${anchor}`;
   }
   return `<a href="${esc(target)}">${text}</a>`;
  };
  const slugs = new Map();
  renderer.heading = function({tokens,depth}) {
   const text = this.parser.parseInline(tokens);
   // Parse each heading before interpolation so malformed tags cannot consume
   // its closing markup. IDs use the same visible text, including decoded entities.
   const heading = purify.sanitize(text, {RETURN_DOM:true, ALLOWED_TAGS:['a','abbr','b','br','code','del','em','i','img','kbd','mark','s','samp','small','span','strong','sub','sup','u','var']});
   const slug = heading.textContent.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').replace(/\s/g,'-');
   const count = slugs.get(slug)||0; slugs.set(slug,count+1);
   return `<h${depth} id="${esc(slug+(count?'-'+count:''))}">${heading.innerHTML}</h${depth}>`;
  };
  await page(`${lang}/docs/${file.replace('.md','.html')}`,lang,/^# (.+)$/m.exec(md)?.[1]||t.docs,`<article class="documentation">${purify.sanitize(marked.parse(md,{renderer}))}</article>`);
 }
}
await writeFile(`${out}/index.html`,`<!doctype html><html lang="en"><head>${verification}<meta charset="utf-8"><meta http-equiv="refresh" content="0;url=en/"><title>Galeata</title><link rel="canonical" href="${base}en/"></head><body><a href="en/">Galeata</a></body></html>`);
await writeFile(`${out}/.nojekyll`,'');
const indexes = [];
for (const lang of locales) {
 const t = messages[lang];
 const text = `# Galeata\n\n> ${t.whatAnswer}\n\n${t.platform}\n\n${t.requirementsDetail}\n\n${t.license}\n\n## ${t.facts}\n\n- [${t.facts}](${base}${lang}/facts.md)\n- [${t.install}](${base}${lang}/docs/installation.md)\n\n## ${t.docs}\n\n${[...docFiles].filter(f=>f.startsWith(`docs/${lang}/`)).sort().map(f=>`- [${f.split('/').at(-1)}](${base}${lang}/docs/${f.split('/').at(-1)})`).join('\n')}\n\n## GitHub\n\n- [Galeata](${repo})\n- [${t.news}](${repo}/releases)\n`;
 await writeFile(`${out}/${lang}/llms.txt`,text);
 indexes.push(`- [${lang}](${base}${lang}/llms.txt): ${t.description}`);
}
await writeFile(`${out}/llms.txt`,`# Galeata\n\n> ${messages.en.whatAnswer}\n\n${messages.en.platform}\n\n${messages.en.requirementsDetail}\n\n${messages.en.license}\n\n## ${messages.en.facts}\n\n- [${messages.en.facts}](${base}en/facts.md)\n\n## ${messages.en.docs}\n\n${indexes.join('\n')}\n\n## GitHub\n\n- [Galeata](${repo})\n- [${messages.en.news}](${repo}/releases)\n`);
await writeFile(`${out}/robots.txt`,`User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`);
await writeFile(`${out}/sitemap.xml`,`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(p=>`<url><loc>${esc(canonical(p))}</loc></url>`).join('')}</urlset>`);
await writeFile(`${out}/releases.xml`,`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Galeata</title><link>${base}</link><description>Galeata GitHub Releases</description>${releases.map(r=>`<item><title>${esc(r.name||r.tag_name)}</title><link>${repo}/releases/tag/${encodeURIComponent(r.tag_name)}</link><guid>${repo}/releases/tag/${encodeURIComponent(r.tag_name)}</guid><description>${esc(r.body)}</description></item>`).join('')}</channel></rss>`);
console.log(`Built ${pages.length} pages`);
