/**
 * /robots.txt. Everything may be crawled except Pagefind's index files, which
 * are search data, not pages. Staging and previews are kept out of search by
 * the noindex header in public/_headers, not here: a crawler that obeys a
 * Disallow never sees that header.
 */
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nDisallow: /pagefind/\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
