// Turns the blog posts into complete static HTML pages. Used only at build
// time by scripts/prerender-seo.mjs; the pages don't load the React app.
// It lives under src/ so Tailwind sees the class names below and keeps them
// in the built CSS.

const SITE_NAME = 'ChipTuneFiles';
const condensed = 'font-stretch:72%';

export const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const formatDate = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Styling for the article HTML in posts.js.
const PROSE = [
  'text-[17px] leading-[1.75] text-white/80',
  '[&_p]:mt-5',
  '[&_h2]:mt-12 [&_h2]:mb-1 [&_h2]:font-display [&_h2]:font-extrabold [&_h2]:uppercase [&_h2]:text-[1.7rem] [&_h2]:leading-tight [&_h2]:text-white',
  '[&_h3]:mt-8 [&_h3]:font-semibold [&_h3]:text-xl [&_h3]:text-white',
  '[&_strong]:text-white [&_strong]:font-semibold',
  '[&_a]:text-[#ef3a2f] [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-white',
  '[&_ul]:mt-5 [&_ul]:space-y-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:marker:text-[#d7261e]',
  '[&_ol]:mt-5 [&_ol]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:marker:text-[#d7261e] [&_ol]:marker:font-semibold',
  '[&_table]:mt-6 [&_table]:w-full [&_table]:text-[15px] [&_table]:border-collapse',
  '[&_th]:text-left [&_th]:font-semibold [&_th]:text-white [&_th]:bg-white/5 [&_th]:p-3 [&_th]:border [&_th]:border-white/10',
  '[&_td]:p-3 [&_td]:border [&_td]:border-white/10 [&_td]:align-top',
  // Phones: tighter cells, and a wide table scrolls by itself, not the page.
  'max-sm:[&_table]:block max-sm:[&_table]:overflow-x-auto max-sm:[&_table]:text-[14px] max-sm:[&_th]:p-2 max-sm:[&_td]:p-2',
].join(' ');

const logo = `
<span class="relative block overflow-hidden" style="width:168px;height:36px">
  <img src="/logo.png" alt="${SITE_NAME}" width="250" height="167" class="absolute max-w-none mix-blend-lighten" style="width:250px;height:167px;left:-36px;top:-59px">
</span>`;

const header = `
<header class="sticky top-0 z-50 bg-[#111111]/95 backdrop-blur border-b border-white/10">
  <div class="max-w-[1200px] mx-auto px-5 flex items-center justify-between h-16">
    <a href="/" aria-label="${SITE_NAME} home">${logo}</a>
    <nav class="flex items-center gap-4 sm:gap-6 text-[13px]" aria-label="Main navigation">
      <a href="/" class="hidden sm:inline text-white/60 hover:text-white transition-colors">Home</a>
      <a href="/blog" class="text-white/60 hover:text-white transition-colors">Guides</a>
      <a href="/login" class="hidden sm:inline text-white/80 hover:text-white">File Portal Login</a>
      <a href="/register" class="font-semibold bg-[#d7261e] hover:bg-[#ef3a2f] text-white px-4 py-2 transition-colors">Register</a>
    </nav>
  </div>
</header>`;

const footer = (year) => `
<footer class="border-t border-white/10 text-white/50">
  <div class="max-w-[1200px] mx-auto px-5 py-10 flex flex-col md:flex-row gap-6 md:items-center justify-between text-sm">
    <div>
      ${logo}
      <p class="mt-3 max-w-sm">ECU and TCU calibration files for workshops, tuners and resellers.</p>
    </div>
    <nav class="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer navigation">
      <a href="/" class="hover:text-white transition-colors">Home</a>
      <a href="/blog" class="hover:text-white transition-colors">Guides</a>
      <a href="/terms" class="hover:text-white transition-colors">Terms of Service</a>
      <a href="/privacy" class="hover:text-white transition-colors">Privacy Policy</a>
      <a href="/refund-policy" class="hover:text-white transition-colors">Refund Policy</a>
    </nav>
  </div>
  <div class="border-t border-white/10">
    <p class="max-w-[1200px] mx-auto px-5 py-5 text-xs text-white/35">© ${year} chiptunefiles.com</p>
  </div>
</footer>`;

const cta = `
<aside class="mt-14 border border-white/10 bg-white/[0.03] p-7 sm:p-9" aria-label="Order a tuning file">
  <p class="font-tech text-[11px] uppercase tracking-[0.18em] text-[#ef3a2f]">ChipTuneFiles file service</p>
  <p class="mt-3 font-display font-extrabold uppercase text-[1.9rem] leading-tight text-white" style="${condensed}">Need a file for this car?</p>
  <p class="mt-3 text-white/70 max-w-xl">Upload the original read and get a file written for your exact ECU, usually in under 15 minutes during working hours. Free revisions on every job.</p>
  <div class="mt-6 flex flex-wrap gap-3">
    <a href="/register" class="font-semibold bg-[#d7261e] hover:bg-[#ef3a2f] text-white px-5 py-3 transition-colors">Create a free account</a>
    <a href="/" class="border border-white/20 hover:border-white text-white px-5 py-3 transition-colors">See all services</a>
  </div>
</aside>`;

const postCard = (p) => `
<a href="/blog/${p.slug}" class="group block border border-white/10 hover:border-white/30 bg-white/[0.02] p-6 transition-colors">
  <p class="font-tech text-[11px] uppercase tracking-[0.18em] text-white/40">${formatDate(p.date)} · ${p.readMinutes} min read</p>
  <h2 class="mt-3 text-xl font-semibold text-white group-hover:text-[#ef3a2f] transition-colors">${escapeHtml(p.title)}</h2>
  <p class="mt-3 text-[15px] leading-relaxed text-white/60">${escapeHtml(p.description)}</p>
  <span class="mt-4 inline-block text-sm text-white/80 group-hover:text-white">Read the guide →</span>
</a>`;

function layout(main, year) {
  return `<div class="bg-[#111111] text-[#f2efe9] min-h-screen antialiased selection:bg-[#d7261e] selection:text-white">
${header}
${main}
${footer(year)}
</div>`;
}

/** Body of /blog: the list of all articles. */
export function renderBlogIndex(posts, year) {
  const main = `
<main class="max-w-[1200px] mx-auto px-5 py-14 sm:py-20">
  <p class="font-tech text-[11px] uppercase tracking-[0.18em] text-[#ef3a2f]">Guides</p>
  <h1 class="mt-3 font-display font-extrabold uppercase leading-[0.95] text-[2.6rem] sm:text-[3.6rem] text-white" style="${condensed}">ECU &amp; TCU tuning guides</h1>
  <p class="mt-5 max-w-2xl text-[17px] leading-relaxed text-white/70">Practical guides for workshops and tuners: tuning stages, reading ECUs, gearbox tuning and choosing the right tools.</p>
  <div class="mt-12 grid gap-5 md:grid-cols-2">
    ${posts.map(postCard).join('\n')}
  </div>
  ${cta}
</main>`;
  return layout(main, year);
}

/** Body of /blog/<slug>: one article plus links to the others. */
export function renderBlogPost(post, posts, year) {
  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 4);
  const main = `
<main class="max-w-[1200px] mx-auto px-5 py-12 sm:py-16">
  <nav class="text-[13px] text-white/45" aria-label="Breadcrumb">
    <a href="/" class="hover:text-white">Home</a> <span aria-hidden="true">/</span>
    <a href="/blog" class="hover:text-white">Guides</a>
  </nav>
  <article class="mt-6 max-w-[46rem]">
    <h1 class="font-display font-extrabold uppercase leading-[0.98] text-[2.3rem] sm:text-[3.2rem] text-white" style="${condensed}">${escapeHtml(post.title)}</h1>
    <p class="mt-5 font-tech text-[11px] uppercase tracking-[0.18em] text-white/45">
      <time datetime="${post.updated || post.date}">${formatDate(post.updated || post.date)}</time> · ${post.readMinutes} min read · By the ${SITE_NAME} team
    </p>
    <div class="mt-4 ${PROSE}">
      ${post.body}
    </div>
    ${cta}
  </article>
  ${others.length ? `
  <section class="mt-20" aria-label="More guides">
    <h2 class="font-display font-extrabold uppercase text-[1.7rem] text-white" style="${condensed}">More guides</h2>
    <div class="mt-6 grid gap-5 md:grid-cols-2">
      ${others.map(postCard).join('\n')}
    </div>
  </section>` : ''}
</main>`;
  return layout(main, year);
}
