/**
 * Reading time, shown for myths and blog posts only: they are the long reads
 * (creatures and gods are shorter reference entries, where a time adds noise).
 */
import { parse } from 'node-html-parser';
import type { MenuItem, WPBlock, WPCategory, WPEntry } from '@/types/wp';
import { mythologies } from './menu';
import { getAllCategories, getAllEntries, getAllPosts, getPrimaryMenu } from './wp';

/** Typical silent reading speed for Spanish prose (about 218 words per minute in published studies). */
const WORDS_PER_MINUTE = 220;

/** Blocks holding the running text. Galleries, images and custom HTML (tables of contents, JSON-LD) don't count. */
const TEXT_BLOCKS = new Set([
  'core/paragraph',
  'core/heading',
  'core/list',
  'core/quote',
  'core/verse',
  'core/table',
  'core/freeform',
]);

/** Words of running text in a block; 0 for blocks that aren't text (galleries, images, custom HTML). */
export function blockWords(block: WPBlock): number {
  if (!TEXT_BLOCKS.has(block.name)) return 0;
  // Lists render from dynamicContent; the other blocks only have originalContent.
  const html = block.dynamicContent || block.originalContent || '';
  return parse(html).text.split(/\s+/).filter(Boolean).length;
}

/** Whole minutes to read the page's text, at least 1. */
export function readingMinutes(page: WPEntry): number {
  const words = page.blocks.reduce((sum, block) => sum + blockWords(block), 0);
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/**
 * Myths are the pages filed under a mythology's "Mitos" section, whose
 * category slugs start with `mitos-` (mitos-griegos, mitos-nordicos, …; new
 * mythologies follow the same naming). Listing pages filed there too (the
 * hubs and the menu's section pages, such as /mitos-griegos/) are not myths.
 */
export function mythUris(categories: WPCategory[], menu: MenuItem[]): Set<string> {
  const listings = new Set(mythologies(menu).flatMap((myth) => [myth.href, ...myth.sections.map((s) => s.href)]));
  return new Set(
    categories
      .filter((category) => category.slug.startsWith('mitos-'))
      .flatMap((category) => category.pageUris)
      .filter((uri) => !listings.has(uri)),
  );
}

let cache: { entries: WPEntry[]; times: Map<string, number> } | undefined;

/**
 * Reading minutes by URI, for myths and blog posts. Recomputed when the
 * content is refetched (each dev TTL), otherwise once per build.
 */
export async function getReadingTimes(): Promise<Map<string, number>> {
  const [entries, posts, categories, menu] = await Promise.all([
    getAllEntries(),
    getAllPosts(),
    getAllCategories(),
    getPrimaryMenu(),
  ]);
  if (cache?.entries === entries) return cache.times;

  const myths = mythUris(categories, menu);
  const posted = new Set(posts.map((post) => post.uri));
  const times = new Map(
    entries
      .filter((entry) => myths.has(entry.uri) || posted.has(entry.uri))
      .map((entry) => [entry.uri, readingMinutes(entry)]),
  );
  cache = { entries, times };
  return times;
}
