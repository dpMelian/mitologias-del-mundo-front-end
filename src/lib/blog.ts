/**
 * The blog: WordPress posts, as opposed to the encyclopedia's pages. On the
 * live site they were listed by a "Blog" recent-posts widget on every page;
 * here the footer lists the latest ones and `/blog/` lists them all.
 */
import type { Crumb, WPEntry, WPPost } from '@/types/wp';

/** The blog index (`src/pages/blog.astro`). */
export const BLOG: Crumb = { label: 'Blog', href: '/blog/' };

export function isPost(entry: WPEntry): entry is WPPost {
  return 'date' in entry;
}

const DATE_FORMAT = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "2020-11-23T00:57:47" → "2020-11-23", for `<time datetime>`. */
export function isoDay(date: string): string {
  return date.slice(0, 10);
}

/**
 * "2020-11-23T00:57:47" → "23 de noviembre de 2020". WordPress dates are in
 * the site's time zone with no offset, so only the calendar day is read; the
 * build machine's time zone can't move it.
 */
export function formatDate(date: string): string {
  return DATE_FORMAT.format(new Date(`${isoDay(date)}T00:00:00Z`));
}

/** Inicio › Blog. Posts are filed under "Sin categoría", which says nothing to readers. */
export function postCrumbs(): Crumb[] {
  return [{ label: 'Inicio', href: '/' }, BLOG];
}
