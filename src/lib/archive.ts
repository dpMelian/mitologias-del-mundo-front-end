/**
 * Category archives and breadcrumbs, derived from data `lib/wp.ts` already
 * fetched. No network access here.
 */
import { parse } from 'node-html-parser';
import type { Crumb, PageCard, WPCategory, WPImage, WPPage } from '@/types/wp';

const HOME: Crumb = { label: 'Inicio', href: '/' };

/** A category and its ancestors, root first. */
export function categoryChain(category: WPCategory, all: WPCategory[]): WPCategory[] {
  const byId = new Map(all.map((c) => [c.id, c]));
  const chain: WPCategory[] = [];
  for (let c: WPCategory | undefined = category; c; c = c.parentId ? byId.get(c.parentId) : undefined) {
    chain.unshift(c);
  }
  return chain;
}

/** Categories that get an archive page: those with at least one page. */
export function archivedCategories(all: WPCategory[]): WPCategory[] {
  return all.filter((c) => c.pageUris.length > 0);
}

const toCrumb = (c: WPCategory): Crumb => ({ label: c.name, href: c.uri });

/** Breadcrumbs for a category archive, ending at the category itself. */
export function categoryCrumbs(category: WPCategory, all: WPCategory[]): Crumb[] {
  return [HOME, ...categoryChain(category, all).map(toCrumb)];
}

/**
 * Breadcrumbs for a page: its deepest category's chain. Pages are usually
 * filed under every ancestor too (Zeus: Mitología griega, Deidades griegas,
 * Dioses del olimpo), so the longest chain is the most specific.
 */
export function pageCrumbs(page: WPPage, all: WPCategory[]): Crumb[] {
  const archived = new Set(archivedCategories(all).map((c) => c.id));
  const chains = all
    .filter((c) => c.pageUris.includes(page.uri))
    .map((c) => categoryChain(c, all))
    .filter((chain) => chain.every((c) => archived.has(c.id)));
  if (chains.length === 0) return [];

  const deepest = chains.reduce((a, b) => (b.length > a.length ? b : a));
  return [HOME, ...deepest.map(toCrumb)];
}

/** Plain-text summary from a page's first non-empty paragraph. */
export function excerpt(page: WPPage, maxLength = 170): string {
  for (const block of page.blocks) {
    if (block.name !== 'core/paragraph') continue;
    const text = parse(block.originalContent ?? '').text.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    if (text.length <= maxLength) return text;
    const cut = text.slice(0, maxLength);
    return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.]+$/, '')}…`;
  }
  return '';
}

/** The first `core/image` in a page, as a card image. */
export function firstContentImage(page: WPPage): WPImage | null {
  for (const block of page.blocks) {
    if (block.name !== 'core/image') continue;
    const img = parse(block.originalContent ?? '').querySelector('img');
    const src = img?.getAttribute('src');
    if (!img || !src) continue;
    return {
      src,
      srcSet: img.getAttribute('srcset') ?? null,
      width: Number(img.getAttribute('width')) || null,
      height: Number(img.getAttribute('height')) || null,
      alt: img.getAttribute('alt') ?? '',
    };
  }
  return null;
}

/**
 * Card images prefer the FooGallery tile that links to the page (the image
 * editors chose to represent it), then the page's first content image.
 */
export function pageCards(uris: string[], pages: WPPage[]): PageCard[] {
  const byUri = new Map(pages.map((p) => [p.uri, p]));
  const tileImages = new Map<string, WPImage>();
  for (const page of pages) {
    for (const block of page.blocks) {
      for (const item of block.gallery ?? []) {
        if (item.image && !tileImages.has(item.href)) tileImages.set(item.href, item.image);
      }
    }
  }

  return uris.flatMap((uri) => {
    const page = byUri.get(uri);
    if (!page) return [];
    return [
      {
        href: page.uri,
        title: page.title,
        excerpt: excerpt(page),
        image: tileImages.get(page.uri) ?? firstContentImage(page),
      },
    ];
  });
}
