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

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const { siteUrl, pages } = JSON.parse(readFileSync(join(root, 'src/seo-routes.json'), 'utf8'));
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const rewrites = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')).rewrites || [];

// Without its rewrite, Vercel would serve a page the generic index.html.
for (const path of Object.keys(pages)) {
  if (path === '/') continue;
  const ok = rewrites.some((r) => r.source === path && r.destination === `${path}/index.html`);
  if (!ok) throw new Error(`prerender-seo: add { "source": "${path}", "destination": "${path}/index.html" } to vercel.json rewrites, before the catch-all`);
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
