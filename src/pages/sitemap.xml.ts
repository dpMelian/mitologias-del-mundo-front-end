/**
 * /sitemap.xml: every page the build makes, at its public URL. It replaces All
 * in One SEO's sitemap index at the same address (where Search Console reads
 * it), and its three child sitemaps redirect here (public/_redirects).
 *
 * The routes listed here must match the pages built: `npm run check` fails if
 * a built page is missing from it or it lists a page that wasn't built.
 */
import type { APIRoute } from 'astro';
import { archivedCategories } from '@/lib/archive';
import { BLOG, isoDay, isPost } from '@/lib/blog';
import { TEACHERS } from '@/lib/docentes';
import { getAllCategories, getAllEntries, getFrontPage } from '@/lib/wp';

interface Url {
  path: string;
  /** WordPress date; only the day is written, so the build's time zone can't shift it. */
  modified?: string;
}

const latest = (dates: string[]) => dates.reduce<string | undefined>((a, b) => (!a || b > a ? b : a), undefined);
const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const [front, entries, categories] = await Promise.all([getFrontPage(), getAllEntries(), getAllCategories()]);
  const modifiedByUri = new Map(entries.map((entry) => [entry.uri, entry.modified]));
  const posts = entries.filter(isPost);

  const urls: Url[] = [
    { path: '/', modified: front.modified },
    ...entries.filter((entry) => entry.uri !== front.uri).map((entry) => ({ path: entry.uri, modified: entry.modified })),
    // An archive changes when one of its entries does.
    ...archivedCategories(categories).map((category) => ({
      path: category.uri,
      modified: latest(category.pageUris.flatMap((uri) => modifiedByUri.get(uri) ?? [])),
    })),
    { path: BLOG.href, modified: latest(posts.map((post) => post.modified)) },
    { path: TEACHERS.href },
  ];

  const body = urls
    .map(({ path, modified }) => {
      const lastmod = modified ? `<lastmod>${isoDay(modified)}</lastmod>` : '';
      return `<url><loc>${escapeXml(new URL(path, site).href)}</loc>${lastmod}</url>`;
    })
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
