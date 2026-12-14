// Runs after "vite build": writes one static, crawlable page per project (TR + EN) from Firestore,
// plus the sitemap, llms.txt entries and internal links on the home page.
// The pages carry no app code, so search engines and AI crawlers see everything without JavaScript.
// Re-run the build and deploy after adding or renaming a project.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const SITE = 'https://atakanclskn.me';
const DIST = 'dist';
const API = 'https://firestore.googleapis.com/v1/projects/atakanclskn-portfolio/databases/(default)/documents/projects?pageSize=200';
const today = new Date().toISOString().slice(0, 10);

const decode = (v) => {
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('arrayValue' in v) return (v.arrayValue.values ?? []).map(decode);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, decode(x)]));
  return undefined;
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const web = (url) => (/^https?:\/\//i.test(url ?? '') ? url : '');
const slugify = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const short = (s, n = 155) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, t.lastIndexOf(' ', n))}…`;
};
const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const res = await fetch(API);
if (!res.ok) throw new Error(`Firestore read failed: ${res.status}`);
const taken = new Set();
const projects = (await res.json()).documents.map((d) => {
  const p = Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, decode(v)]));
  const title = { TR: p.title.TR.trim(), EN: (p.title.EN || p.title.TR).trim() };
  let slug = slugify(title.EN) || d.name.split('/').pop();
  while (taken.has(slug)) slug += '-2';
  taken.add(slug);
  return { ...p, title, slug };
});
if (!projects.length) throw new Error('No projects returned; refusing to write empty pages');

const L = {
  TR: { lang: 'tr', base: '/projeler', all: 'Projeler', home: 'Ana sayfa', heading: 'Atakan Çalışkan — Projeler',
    intro: 'Yazılım Mühendisi ve Yapay Zekâ Geliştiricisi Atakan Çalışkan’ın bilgisayarlı görü, makine öğrenmesi ve web projeleri.',
    by: 'Geliştiren', visit: 'Projeyi ziyaret et', code: 'Kaynak kod', tech: 'Teknolojiler', other: 'Diğer projeler' },
  EN: { lang: 'en', base: '/en/projects', all: 'Projects', home: 'Home', heading: 'Atakan Çalışkan — Projects',
    intro: 'Computer vision, machine learning and web projects by Atakan Çalışkan, software engineer and AI developer.',
    by: 'Built by', visit: 'Visit project', code: 'Source code', tech: 'Technologies', other: 'Other projects' },
};

const shell = await readFile(join(DIST, 'index.html'), 'utf8');
const analytics = shell.match(/<!-- Google Analytics 4 -->[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/)?.[0] ?? '';

const page = ({ lang, path, alt, title, description, image, jsonLd, body }) => {
  const url = SITE + path;
  const tr = lang === 'TR' ? url : SITE + alt;
  const en = lang === 'EN' ? url : SITE + alt;
  return `<!DOCTYPE html>
<html lang="${L[lang].lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="Atakan Çalışkan">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="tr" href="${tr}">
<link rel="alternate" hreflang="en" href="${en}">
<link rel="alternate" hreflang="x-default" href="${tr}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image || `${SITE}/og-atakan-caliskan.png`)}">
<meta property="og:site_name" content="Atakan Çalışkan">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#050505">
${jsonLd.map(ld).join('\n')}
${analytics}
<style>
body{margin:0;background:#050505;color:#e5e5e5;font:16px/1.7 system-ui,-apple-system,"Segoe UI",sans-serif}
main,header,footer{max-width:46rem;margin:0 auto;padding:1.25rem 1.25rem}
a{color:#f87171}h1{font-size:2rem;line-height:1.2;margin:.5rem 0 1rem}h2{font-size:1.2rem;margin:2rem 0 .5rem}
img{max-width:100%;height:auto;max-height:26rem;border-radius:1rem;display:block;margin:0 auto}
ul.tags{display:flex;flex-wrap:wrap;gap:.5rem;padding:0;list-style:none}ul.tags li{border:1px solid #333;border-radius:99px;padding:.1rem .8rem;font-size:.9rem}
header{display:flex;justify-content:space-between;gap:1rem}header a{text-decoration:none;font-weight:600}
</style>
</head>
<body>
<header><a href="/">Atakan Çalışkan</a><a href="${alt}" hreflang="${lang === 'TR' ? 'en' : 'tr'}">${lang === 'TR' ? 'English' : 'Türkçe'}</a></header>
<main>
${body}
</main>
<footer><a href="/">${L[lang].home}</a> · <a href="${L[lang].base}">${L[lang].all}</a> · <a href="https://github.com/atakanclskn" rel="me">GitHub</a> · <a href="https://linkedin.com/in/atakanclskn" rel="me">LinkedIn</a></footer>
</body>
</html>
`;
};

const write = async (path, html) => {
  const file = join(DIST, `${path.slice(1)}.html`);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
};

const list = (lang, items) => `<ul>${items.map((p) => `<li><a href="${L[lang].base}/${p.slug}">${esc(p.title[lang])}</a>: ${esc(short(p.description?.[lang], 140))}</li>`).join('')}</ul>`;
const urls = [{ tr: '/', en: null }];

for (const lang of ['TR', 'EN']) {
  const t = L[lang];
  const other = L[lang === 'TR' ? 'EN' : 'TR'];
  await write(t.base, page({
    lang, path: t.base, alt: other.base, title: t.heading, description: short(t.intro), image: '',
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.heading, url: SITE + t.base,
      about: { '@id': `${SITE}/#person` },
      hasPart: projects.map((p) => ({ '@type': 'CreativeWork', name: p.title[lang], url: `${SITE}${t.base}/${p.slug}` })) }],
    body: `<h1>${esc(t.heading)}</h1><p>${esc(t.intro)}</p>${list(lang, projects)}`,
  }));

  for (const p of projects) {
    const path = `${t.base}/${p.slug}`;
    const description = p.description?.[lang] || p.description?.TR || '';
    const link = web(p.link);
    const code = web(p.githubUrl);
    const image = web(p.mainImage);
    await write(path, page({
      lang, path, alt: `${other.base}/${p.slug}`, title: `${p.title[lang]} — Atakan Çalışkan`, description: short(description), image,
      jsonLd: [
        { '@context': 'https://schema.org', '@type': code ? 'SoftwareSourceCode' : 'CreativeWork', name: p.title[lang], description,
          url: SITE + path, inLanguage: t.lang, ...(image && { image }), ...(code && { codeRepository: code }), ...(link && { sameAs: link }),
          ...(p.startDate && { dateCreated: p.startDate }), keywords: (p.skills ?? []).join(', '),
          author: { '@type': 'Person', '@id': `${SITE}/#person`, name: 'Atakan Çalışkan', url: `${SITE}/` } },
        { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Atakan Çalışkan', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: t.all, item: SITE + t.base },
          { '@type': 'ListItem', position: 3, name: p.title[lang], item: SITE + path }] },
      ],
      body: `<p>${esc(p.category)}</p><h1>${esc(p.title[lang])}</h1>
${image ? `<img src="${esc(image)}" alt="${esc(`${p.title[lang]} — Atakan Çalışkan`)}">` : ''}
<p>${esc(description).replace(/\n+/g, '</p><p>')}</p>
<p>${t.by}: <a href="/">Atakan Çalışkan</a></p>
${p.skills?.length ? `<h2>${t.tech}</h2><ul class="tags">${p.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
<p>${link ? `<a href="${esc(link)}">${t.visit}</a>` : ''}${link && code && code !== link ? ' · ' : ''}${code && code !== link ? `<a href="${esc(code)}">${t.code}</a>` : ''}</p>
<h2>${t.other}</h2>${list(lang, projects.filter((x) => x !== p))}`,
    }));
  }
}

urls.push({ tr: L.TR.base, en: L.EN.base }, ...projects.map((p) => ({ tr: `${L.TR.base}/${p.slug}`, en: `${L.EN.base}/${p.slug}` })));
const entry = ({ tr, en }, loc) => `  <url><loc>${SITE}${loc}</loc><lastmod>${today}</lastmod>${en ? `<xhtml:link rel="alternate" hreflang="tr" href="${SITE}${tr}"/><xhtml:link rel="alternate" hreflang="en" href="${SITE}${en}"/>` : ''}</url>`;
await writeFile(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.flatMap((u) => [entry(u, u.tr), ...(u.en ? [entry(u, u.en)] : [])]).join('\n')}
</urlset>
`);

// Home page: real links to every project for crawlers (inside the pre-render shell React replaces)
const marker = /(\s*<h2[^>]*>Bağlantılar<\/h2>)/;
if (!marker.test(shell)) throw new Error('Home page shell marker not found');
await writeFile(join(DIST, 'index.html'), shell.replace(marker,
  `\n        <h2 style="font-size:1.375rem;margin:2rem 0 .5rem"><a href="${L.TR.base}">Tüm projeler</a> · <a href="${L.EN.base}" lang="en">All projects</a></h2>\n        <ul>${projects.map((p) => `<li><a href="${L.TR.base}/${p.slug}">${esc(p.title.TR)}</a></li>`).join('')}</ul>$1`));

const llms = await readFile(join(DIST, 'llms.txt'), 'utf8');
await writeFile(join(DIST, 'llms.txt'), `${llms.trimEnd()}

## Projects (built by Atakan Çalışkan)
${projects.map((p) => `- [${p.title.EN}](${SITE}${L.EN.base}/${p.slug}): ${short(p.description?.EN, 200)}`).join('\n')}
`);

console.log(`seo-pages: ${projects.length} projects, ${urls.length * 2 - 1} sitemap URLs\n${projects.map((p) => p.slug).join(' ')}`);
