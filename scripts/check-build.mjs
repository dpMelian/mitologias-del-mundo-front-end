// Checks the build in dist/ before it may be deployed. Exits non-zero, with
// the reasons, if any check fails. Run it after `npm run build`:
//
//   npm run check
//
// 1. Enough pages were built: a near-empty build (WordPress unreachable, the
//    application password revoked, a plugin update that changed the schema)
//    must never replace the live site.
// 2. Every URL in the live WordPress sitemap has a page in dist/. Existing URLs
//    carry the site's search ranking, so losing one is a deploy blocker.
// 3. The home page, the search index, the feed and ads.txt (AdSense limits ads on a site
//    without it) exist.
// 4. The WordPress application password appears nowhere in the output.
// 5. AdSense is on every page of a production build (DEPLOY_ENV=production)
//    and on no page of any other build (staging, previews, local builds), so
//    the live site never ships without ads and no other host loads them.
//    The same goes for Google Analytics, whose tag must also never be written
//    into a page: src/scripts/analytics.ts loads it after consent.
// 6. Our own sitemap.xml lists exactly the pages built, and every page has a
//    description, a share image and a canonical URL that is its sitemap URL.
// 7. Every page has our structured data (lib/seo.ts): one JSON-LD graph whose
//    page node is the canonical URL, and every JSON-LD block on it parses
//    (WordPress content adds its own on a few pages).
//
// Reads WP_DOMAIN, DEPLOY_ENV (and WP_APP_PASSWORD, if set) from the
// environment; the npm script loads .env when there is one. Run it with the
// same DEPLOY_ENV as the build.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';

/** Well under the ~145 pages built today; only a broken build gets this low. */
const MIN_PAGES = 100;

/**
 * Sitemap URLs that are deliberately not built. Each needs a reason, and a
 * redirect at deploy if the URL had traffic.
 */
const NOT_BUILT = new Set([]);

const failures = [];
const fail = (message) => failures.push(message);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

if (!existsSync(DIST)) {
  console.error('No dist/ folder: run `npm run build` first.');
  process.exit(1);
}

const files = walk(DIST);
const pages = files.filter((f) => f.endsWith('index.html') && !f.includes('pagefind'));

// 1. Page count.
if (pages.length < MIN_PAGES) {
  fail(`Only ${pages.length} pages were built (expected at least ${MIN_PAGES}).`);
}

// 3. Required files.
for (const required of ['index.html', 'pagefind/pagefind-entry.json', 'ads.txt', 'sitemap.xml', 'feed.xml', 'robots.txt', '_redirects', '_headers', '404.html']) {
  if (!existsSync(join(DIST, required))) fail(`Missing ${required}.`);
}

// 4. No secret in the output. Only text files can hold it.
const secret = process.env.WP_APP_PASSWORD;
if (secret) {
  const variants = [secret, secret.replace(/\s/g, '')];
  for (const file of files.filter((f) => /\.(html|js|css|json|xml|txt)$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    if (variants.some((v) => text.includes(v))) fail(`The application password appears in ${file}.`);
  }
}

// 5. AdSense only where it belongs. Layout.astro puts the tag on every page.
const production = process.env.DEPLOY_ENV === 'production';
const adsTag = 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const withAds = pages.filter((f) => readFileSync(f, 'utf8').includes(adsTag)).length;
if (production && withAds < pages.length) {
  fail(`DEPLOY_ENV is production, but ${pages.length - withAds} of ${pages.length} pages have no AdSense tag.`);
}
if (!production && withAds > 0) {
  fail(`${withAds} pages load AdSense, but DEPLOY_ENV is "${process.env.DEPLOY_ENV ?? ''}", not production.`);
}

// The script that loads Analytics after consent, inline or in a bundle.
const GA_ID = 'G-74TZFD9ECC';
const gaBundles = files.filter((f) => f.endsWith('.js') && readFileSync(f, 'utf8').includes(GA_ID)).map((f) => f.slice(DIST.length));
let withAnalytics = 0;
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  if (html.includes(GA_ID) || gaBundles.some((src) => html.includes(src))) withAnalytics++;
  if (/<script[^>]+src="[^"]*googletagmanager\.com/.test(html)) fail(`${file} loads Google's tag without asking for consent.`);
}
if (production && withAnalytics < pages.length) {
  fail(`DEPLOY_ENV is production, but ${pages.length - withAnalytics} of ${pages.length} pages have no Analytics script.`);
}
if (!production && withAnalytics > 0) {
  fail(`${withAnalytics} pages load Analytics, but DEPLOY_ENV is "${process.env.DEPLOY_ENV ?? ''}", not production.`);
}

// 6. Our sitemap and each page's head.
if (existsSync(join(DIST, 'sitemap.xml'))) {
  const locs = [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) =>
    m[1].replace(/&amp;/g, '&'),
  );
  const byPath = new Map(locs.map((loc) => [decodeURIComponent(new URL(loc).pathname), loc]));
  for (const path of byPath.keys()) {
    if (!existsSync(join(DIST, path, 'index.html'))) fail(`sitemap.xml lists ${path}, which wasn't built.`);
  }
  for (const file of pages) {
    const path = `/${file.slice(DIST.length + 1).replace(/index\.html$/, '')}`;
    const html = readFileSync(file, 'utf8');
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1].replace(/&amp;/g, '&');
    if (!byPath.has(path)) fail(`${path} was built but isn't in sitemap.xml.`);
    else if (canonical !== byPath.get(path)) fail(`${path} has canonical ${canonical ?? '(none)'}, not ${byPath.get(path)}.`);
    if (!/<meta name="description" content="[^"]+"/.test(html)) fail(`${path} has no meta description.`);
    if (!/<meta property="og:image" content="https:\/\/[^"]+"/.test(html)) fail(`${path} has no og:image.`);
    checkStructuredData(path, html, canonical);
  }
}

// 2. Sitemap parity.
const domain = process.env.WP_DOMAIN?.replace(/\/+$/, '');
if (!domain) {
  fail('WP_DOMAIN is not set, so the sitemap could not be checked.');
} else {
  try {
    const urls = await sitemapUrls(`${domain}/sitemap.xml`);
    if (urls.length === 0) fail('The live sitemap lists no URLs.');

    const missing = urls
      .map((url) => new URL(url).pathname)
      .filter((path) => !NOT_BUILT.has(path))
      .filter((path) => !existsSync(join(DIST, decodeURIComponent(path), 'index.html')));
    for (const path of missing) fail(`In the live sitemap but not built: ${path}`);

    console.log(`Sitemap: ${urls.length} URLs, ${missing.length} missing.`);
  } catch (error) {
    fail(`Could not read the live sitemap: ${error.message}`);
  }
}

console.log(`Pages built: ${pages.length}.`);
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('All build checks passed.');

/** 7. Our JSON-LD graph, and every other JSON-LD block, on one page. */
function checkStructuredData(path, html, canonical) {
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const graphs = [];
  for (const text of blocks) {
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data['@graph'])) graphs.push(data['@graph']);
    } catch (error) {
      fail(`${path} has JSON-LD that doesn't parse: ${error.message}`);
    }
  }
  const ours = graphs.filter((graph) => graph.some((node) => node['@type'] === 'WebSite'));
  if (ours.length !== 1) return fail(`${path} has ${ours.length} site JSON-LD graphs, not 1.`);
  const page = ours[0].find((node) => node['@type'] === 'WebPage' || node['@type'] === 'CollectionPage');
  if (!page) fail(`${path} has no WebPage in its JSON-LD.`);
  else if (page.url !== canonical) fail(`${path} has JSON-LD url ${page.url}, not its canonical ${canonical}.`);
}

/** All page URLs in a sitemap, following sitemap indexes. */
async function sitemapUrls(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'mitologias-build-check' }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  const xml = await response.text();
  const locs = [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*(.*?)\s*(?:\]\]>)?\s*<\/loc>/g)].map((m) => m[1]);
  if (/<sitemapindex[\s>]/.test(xml)) {
    return (await Promise.all(locs.map(sitemapUrls))).flat();
  }
  return locs;
}
