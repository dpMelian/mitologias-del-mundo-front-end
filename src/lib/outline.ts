/**
 * Section anchors and the "En esta página" outline for articles. WordPress
 * saves most headings without an id; hand-written tables of contents on a few
 * hub pages link to the ids that do exist, so those are kept as they are.
 */
import { parse } from 'node-html-parser';
import type { WPBlock, WPEntry } from '@/types/wp';

export interface OutlineEntry {
  id: string;
  /** Plain text. */
  label: string;
}

/** Ids the page shell already uses: skip link target, nav, search template, outline, books and related labels, home grid. */
const RESERVED_IDS = [
  'contenido',
  'site-nav',
  'search-modal',
  'outline-title',
  'para-seguir-leyendo',
  'related-title',
  'mitologias',
  'mitologias-titulo',
];

/** "¿Qué es un mito?" → "que-es-un-mito" */
export function slugify(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'seccion';
}

const h2Of = (block: WPBlock) =>
  block.name === 'core/heading' && block.originalContent?.includes('<h2')
    ? parse(block.originalContent).querySelector('h2')
    : null;

const textOf = (el: { text: string }) => el.text.replace(/\s+/g, ' ').trim();

/**
 * Gives every h2 heading block an id, unique within its page. Runs once when
 * pages are fetched (`lib/wp.ts`), so the rendered HTML and the outline agree.
 */
export function addHeadingIds(pages: WPEntry[]): void {
  for (const page of pages) {
    const taken = new Set(RESERVED_IDS);
    for (const block of page.blocks) {
      for (const match of (block.originalContent ?? '').matchAll(/\sid=["']([^"']+)["']/g)) taken.add(match[1]);
    }

    for (const block of page.blocks) {
      if (block.name !== 'core/heading' || !block.originalContent?.includes('<h2')) continue;
      const root = parse(block.originalContent);
      const h2 = root.querySelector('h2');
      if (!h2 || h2.getAttribute('id')) continue;
      const label = textOf(h2);
      if (!label) continue;

      const base = slugify(label);
      let id = base;
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
      taken.add(id);

      h2.setAttribute('id', id);
      block.originalContent = root.toString();
    }
  }
}

/** The page's h2 sections, in order, for the article outline. */
export function pageOutline(page: WPEntry): OutlineEntry[] {
  return page.blocks.flatMap((block) => {
    const h2 = h2Of(block);
    const id = h2?.getAttribute('id');
    const label = h2 ? textOf(h2) : '';
    return id && label ? [{ id, label }] : [];
  });
}
