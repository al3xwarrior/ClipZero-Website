// Run with Node 22+ from Website. All output is ordinary, deployable HTML.
import { readFileSync, writeFileSync } from 'node:fs';
import { tables, comparison } from './tables.mjs';

const base = 'https://clipzero.app';
const repo = 'https://github.com/al3xwarrior/ClipZero';
const paths = ['/', '/medal-alternative/', '/compare/medal/', '/compare/outplayed/',
  '/guides/how-to-clip-games/', '/guides/low-end-pc/', '/guides/discord/', '/faq/',
  '/about.html', '/privacy.html'];
const pages = [];
const escape = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const plain = s => s.replace(/<[^>]*>/g, '').replaceAll('&quot;', '"').replaceAll('&amp;', '&').trim();

function block(html, key, content) {
  const start = '<!-- ' + key + ' -->';
  const end = '<!-- /' + key + ' -->';
  const i = html.indexOf(start), j = html.indexOf(end);
  if (i < 0 || j <= i) throw new Error('Missing markers for ' + key);
  return html.slice(0, i + start.length) + '\n' + content + '\n  ' + html.slice(j);
}

for (const path of paths) {
  const file = path.slice(1) + (path.endsWith('/') ? 'index.html' : '');
  let html = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const title = plain(html.match(/<title>(.*?)<\/title>/)[1]);
  const desc = plain(html.match(/<meta name="description" content="(.*?)">/)[1]);
  const url = base + path;
  const slug = path.slice(1).replace(/(\/|\.html)$/, '').replaceAll('/', '-') || 'home';
  const image = base + '/assets/social/' + slug + '.png';
  const graph = [{
    '@type': path === '/about.html' ? 'AboutPage' : 'WebPage', '@id': url + '#page',
    url, name: title, description: desc, inLanguage: 'en', image,
    isPartOf: { '@id': base + '/#website' }, about: { '@id': base + '/#app' }
  }];
  if (path === '/') {
    graph.push({ '@type':'WebSite', '@id':base + '/#website', name:'ClipZero', url },
      { '@type':'SoftwareApplication', '@id':base + '/#app', name:'ClipZero', url,
        operatingSystem:'Windows 10 version 2004 or later, Windows 11',
        applicationCategory:'MultimediaApplication', description:desc, image,
        softwareRequirements:'x64-compatible PC with hardware H.264 encoding and Windows Media Foundation',
        downloadUrl:repo + '/releases/latest', license:repo + '/blob/master/LICENSE',
        offers:{ '@type':'Offer', price:0, priceCurrency:'USD' } });
    for (const [key, value] of Object.entries(tables())) html = block(html, key, value);
  } else if (path.startsWith('/compare/')) {
    html = block(html, 'benchmark', comparison(path.split('/')[2]));
  } else if (path === '/faq/') {
    // Keep each structured answer identical to its visible section.
    const sections = [...html.matchAll(/<section id="[^"]+">([\s\S]*?)<\/section>/g)];
    if (!sections.length) throw Error('Missing FAQ sections');
    graph[0]['@type'] = 'FAQPage';
    graph[0].mainEntity = sections.map(([, section]) => {
      const [, question, answer] = section.match(/<h2>(.*?)<\/h2>\s*([\s\S]+)/);
      return { '@type':'Question', name:plain(question),
        acceptedAnswer:{ '@type':'Answer', text:plain(answer) } };
    });
  }
  const meta = {
    'og:site_name':'ClipZero', 'og:type':'website', 'og:url':url,
    'og:title':title, 'og:description':desc, 'og:image':image,
    'og:image:type':'image/png', 'og:image:width':'1200', 'og:image:height':'630',
    'og:image:alt':title, 'twitter:card':'summary_large_image', 'twitter:title':title,
    'twitter:description':desc, 'twitter:image':image, 'twitter:image:alt':title
  };
  const json = JSON.stringify({'@context':'https://schema.org','@graph':graph},null,2).replaceAll('<','\\u003c');
  const tags = Object.entries(meta).map(([key,value]) =>
    `  <meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${escape(value)}">`);
  html = block(html,'metadata', [`  <link rel="canonical" href="${url}">`, ...tags,
    '  <script type="application/ld+json">', json, '  </script>'].join('\n'));
  writeFileSync(file, html);
  pages.push({url, title, desc});
}

writeFileSync('robots.txt', `User-agent: *
Allow: /

Sitemap: ${base}/sitemap.xml
`);
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => '  <url><loc>' + p.url + '</loc></url>').join('\n')}
</urlset>
`);
writeFileSync('llms.txt', `# ClipZero

> Free, open-source gameplay clipping for Windows. F8 saves a recent replay and F7 saves a screenshot. An optional desktop mode records the whole screen instead of only games. Files stay local unless the user chooses to share or upload them.

## Website

${pages.map(p => '- [' + p.title + '](' + p.url + '): ' + p.desc).join('\n')}

## Software

- [Windows installer and portable ZIP](${repo}/releases/latest)
- [Source code and documentation](${repo})
- [Issue tracker](${repo}/issues)
`);
