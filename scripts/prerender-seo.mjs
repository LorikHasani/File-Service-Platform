// Runs after `vite build`. The app is a single-page app, so every URL used to
// be served the same dist/index.html: Google, WhatsApp, Facebook etc. saw the
// home page's title, description and canonical on /terms, /register and every
// other page. This writes one static copy of index.html per public page
// (dist/terms/index.html, ...) with that page's own tags from
// src/seo-routes.json. vercel.json rewrites each of those paths to its file
// (ahead of the catch-all SPA rewrite), and the app still boots from it.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { posts } from '../src/content/blog/posts.js';
import { renderBlogIndex, renderBlogPost } from '../src/content/blog/render.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const { siteUrl, pages } = JSON.parse(readFileSync(join(root, 'src/seo-routes.json'), 'utf8'));
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const rewrites = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')).rewrites || [];

// Without its rewrite, Vercel would serve a page the generic index.html.
const requiredRewrites = [
  ...Object.keys(pages).filter((p) => p !== '/').map((p) => [p, `${p}/index.html`]),
  ['/blog', '/blog/index.html'],
  ['/blog/:slug', '/blog/:slug/index.html'],
];
for (const [source, destination] of requiredRewrites) {
  const ok = rewrites.some((r) => r.source === source && r.destination === destination);
  if (!ok) throw new Error(`prerender-seo: add { "source": "${source}", "destination": "${destination}" } to vercel.json rewrites, before the catch-all`);
}

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Replace the value of one tag; fail the build if the tag is missing, so a
// change to index.html can't silently ship pages without their tags.
function setTag(html, pattern, value, label) {
  if (!pattern.test(html)) throw new Error(`prerender-seo: ${label} not found in dist/index.html`);
  return html.replace(pattern, (_, before, after) => `${before}${escapeHtml(value)}${after}`);
}

for (const [path, { title, description }] of Object.entries(pages)) {
  const url = path === '/' ? `${siteUrl}/` : `${siteUrl}${path}`;
  let html = template;

  html = setTag(html, /(<title>)[^<]*(<\/title>)/, title, '<title>');
  html = setTag(html, /(<meta name="description" content=")[^"]*(")/, description, 'meta description');
  html = setTag(html, /(<link rel="canonical" href=")[^"]*(")/, url, 'canonical');
  html = setTag(html, /(<meta property="og:url" content=")[^"]*(")/, url, 'og:url');
  html = setTag(html, /(<meta property="og:title" content=")[^"]*(")/, title, 'og:title');
  html = setTag(html, /(<meta property="og:description" content=")[^"]*(")/, description, 'og:description');
  html = setTag(html, /(<meta name="twitter:title" content=")[^"]*(")/, title, 'twitter:title');
  html = setTag(html, /(<meta name="twitter:description" content=")[^"]*(")/, description, 'twitter:description');

  // The FAQ structured data describes the FAQ on the landing page only;
  // Google wants it only where those questions are visible.
  if (path !== '/') {
    // The hero poster is only on the landing page.
    html = html.replace(/\s*<link rel="preload" as="image" href="\/videos\/hero-poster\.jpg"[^>]*>/, '');
    html = html.replace(/\s*<script type="application\/ld\+json">\s*\{\s*"@context": "https:\/\/schema\.org",\s*"@type": "FAQPage"[\s\S]*?<\/script>/, '');
  }

  const file = path === '/' ? join(dist, 'index.html') : join(dist, path.slice(1), 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  console.log(`prerender-seo: ${path} -> ${file.slice(root.length + 1)}`);
}

// ─── Blog ───────────────────────────────────────────────────────────────────
// Fully static pages: the article text is in the HTML and the React app is
// not loaded (its script tag is removed), so they are small and fast.

const year = new Date().getFullYear();
const slugs = new Set();
for (const p of posts) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) throw new Error(`prerender-seo: bad blog slug "${p.slug}"`);
  if (slugs.has(p.slug)) throw new Error(`prerender-seo: duplicate blog slug "${p.slug}"`);
  slugs.add(p.slug);
  for (const key of ['title', 'description', 'date', 'readMinutes', 'body']) {
    if (!p[key]) throw new Error(`prerender-seo: blog post "${p.slug}" is missing ${key}`);
  }
}
const sortedPosts = [...posts].sort((a, b) => (b.updated || b.date).localeCompare(a.updated || a.date));

const ldJson = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
const publisher = {
  '@type': 'Organization',
  name: 'ChipTuneFiles',
  url: siteUrl,
  logo: { '@type': 'ImageObject', url: `${siteUrl}/logo.png` },
};

function staticPage({ path, title, description, ogType, jsonLd, body }) {
  const url = `${siteUrl}${path}`;
  let html = template;
  html = setTag(html, /(<title>)[^<]*(<\/title>)/, title, '<title>');
  html = setTag(html, /(<meta name="description" content=")[^"]*(")/, description, 'meta description');
  html = setTag(html, /(<link rel="canonical" href=")[^"]*(")/, url, 'canonical');
  html = setTag(html, /(<meta property="og:url" content=")[^"]*(")/, url, 'og:url');
  html = setTag(html, /(<meta property="og:type" content=")[^"]*(")/, ogType, 'og:type');
  html = setTag(html, /(<meta property="og:title" content=")[^"]*(")/, title, 'og:title');
  html = setTag(html, /(<meta property="og:description" content=")[^"]*(")/, description, 'og:description');
  html = setTag(html, /(<meta name="twitter:title" content=")[^"]*(")/, title, 'twitter:title');
  html = setTag(html, /(<meta name="twitter:description" content=")[^"]*(")/, description, 'twitter:description');

  // Drop the app: its script, module preloads, the landing page's poster
  // preload and the site-wide structured data. Keep the CSS.
  html = html.replace(/\s*<script type="module"[^>]*><\/script>/g, '');
  html = html.replace(/\s*<link rel="modulepreload"[^>]*>/g, '');
  html = html.replace(/\s*<link rel="preload" as="image" href="\/videos\/hero-poster\.jpg"[^>]*>/, '');
  html = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  if (/<script type="module"/.test(html)) throw new Error('prerender-seo: app script still in a blog page');

  html = html.replace('</head>', `    ${jsonLd.map(ldJson).join('\n    ')}\n  </head>`);
  html = html.replace(/<body>[\s\S]*<\/body>/, () => `<body style="background-color:#111111">\n${body}\n  </body>`);

  const file = join(dist, path.slice(1), 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  console.log(`prerender-seo: ${path} -> ${file.slice(root.length + 1)}`);
}

const breadcrumb = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${siteUrl}${path}` })),
});

staticPage({
  path: '/blog',
  title: 'ECU & TCU Tuning Guides — ChipTuneFiles',
  description: 'Practical ECU and TCU tuning guides for workshops and tuners: Stage 1-3 explained, reading ECUs, DSG gearbox tuning and master vs slave tools.',
  ogType: 'website',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'ChipTuneFiles tuning guides',
      url: `${siteUrl}/blog`,
      publisher,
      blogPost: sortedPosts.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${siteUrl}/blog/${p.slug}`, datePublished: p.date })),
    },
    breadcrumb([['Home', '/'], ['Guides', '/blog']]),
  ],
  body: renderBlogIndex(sortedPosts, year),
});

for (const post of sortedPosts) {
  const path = `/blog/${post.slug}`;
  staticPage({
    path,
    title: `${post.title} | ChipTuneFiles`,
    description: post.description,
    ogType: 'article',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        image: `${siteUrl}/og-image.jpg`,
        datePublished: post.date,
        dateModified: post.updated || post.date,
        author: { '@type': 'Organization', name: 'ChipTuneFiles', url: siteUrl },
        publisher,
        mainEntityOfPage: `${siteUrl}${path}`,
      },
      breadcrumb([['Home', '/'], ['Guides', '/blog'], [post.title, path]]),
    ],
    body: renderBlogPost(post, sortedPosts, year),
  });
}

// ─── Sitemap ────────────────────────────────────────────────────────────────
// Generated here so new blog posts are always listed. Login-only pages and
// the password reset page are left out on purpose.
const today = new Date().toISOString().slice(0, 10);
const latestPost = sortedPosts[0] ? sortedPosts[0].updated || sortedPosts[0].date : today;
const sitemapEntries = [
  ['/', today, 'weekly', '1.0'],
  ['/register', today, 'monthly', '0.9'],
  ['/blog', latestPost, 'weekly', '0.8'],
  ...sortedPosts.map((p) => [`/blog/${p.slug}`, p.updated || p.date, 'monthly', '0.7']),
  ['/login', today, 'monthly', '0.5'],
  ['/terms', today, 'yearly', '0.3'],
  ['/privacy', today, 'yearly', '0.3'],
  ['/refund-policy', today, 'yearly', '0.3'],
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries.map(([path, lastmod, changefreq, priority]) => `  <url>
    <loc>${path === '/' ? `${siteUrl}/` : `${siteUrl}${path}`}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
writeFileSync(join(dist, 'sitemap.xml'), sitemap);
console.log(`prerender-seo: sitemap.xml (${sitemapEntries.length} URLs)`);
