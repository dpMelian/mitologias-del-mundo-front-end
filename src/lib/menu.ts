/**
 * The mythologies and site pages, read from the primary menu. Everything that
 * lists mythologies (header, home, footer) goes through here, so adding one in
 * WordPress needs no code change. Never hard-code the list or its length.
 */
import type { MenuItem, WPCategory } from '@/types/wp';

export interface MythologySection {
  href: string;
  /** Full label, e.g. "Mitos griegos". */
  label: string;
  /** First word, for compact lists ("Mitos"). */
  short: string;
  /** The rest, read out after `short` so repeated words keep distinct link names (" griegos"). */
  rest: string;
}

/**
 * A mythology's accent, the 10% of the 60/30/10 palette (marble, navy,
 * accent). Two values, because no one colour reads on both marble and navy:
 * `light` is for the marble page in light mode (about 5:1), `dark` for the navy
 * bands and the dark theme's night page (5:1 or more).
 */
export interface Accent {
  light: string;
  dark: string;
}

/**
 * Accents by hub page. A mythology missing here gets `DEFAULT_ACCENT`, so a new
 * one works without a code change; add its pair here to give it its own colour,
 * after checking both values for 4.5:1 (light on #f7f5f0, dark on #0b3954).
 */
const ACCENTS: Record<string, Accent> = {
  '/mitologia-griega/': { light: '#b2490b', dark: '#fb9855' },
  '/mitologia-nordica/': { light: '#0a7850', dark: '#10c985' },
  '/mitologia-egipcia/': { light: '#886307', dark: '#f2b42a' },
  '/mitologia-japonesa/': { light: '#d11521', dark: '#ff8175' },
};

/** The site's gold, for pages outside any mythology (home, blog, site pages) and unmapped mythologies. */
export const DEFAULT_ACCENT: Accent = { light: '#856519', dark: '#e2b25a' };

export interface Mythology {
  /** e.g. "Mitología griega" */
  label: string;
  /** The hub page, e.g. `/mitologia-griega/`. */
  href: string;
  sections: MythologySection[];
  accent: Accent;
}

/** Top-level menu entries with a submenu are the mythologies, in menu order. */
export function mythologies(menu: MenuItem[]): Mythology[] {
  return menu
    .filter((item) => item.children.length > 0)
    .map((item) => ({
      label: item.label,
      href: item.href,
      accent: ACCENTS[item.href] ?? DEFAULT_ACCENT,
      sections: item.children
        .map((section) => {
          const [short, ...rest] = section.label.trim().split(/\s+/);
          return { href: section.href, label: section.label.trim(), short, rest: rest.join(' ') };
        })
        // Two sections starting with the same word would read the same in compact lists.
        .filter((section, i, all) => all.findIndex((s) => s.short === section.short) === i),
    }));
}

/** Top-level entries without a submenu: Sobre nosotros, Contacto. */
export function sitePages(menu: MenuItem[]): MenuItem[] {
  return menu.filter((item) => item.children.length === 0);
}

/** The legal pages, linked from the footer. */
export const LEGAL_PAGES = [
  { label: 'Política de privacidad', href: '/politica-privacidad/' },
  { label: 'Política de cookies', href: '/politica-de-cookies-ue/' },
];

/**
 * Pages about the site rather than mythology: the menu's site pages and the
 * legal pages, including the older cookie policy, which is still published
 * though only the EU one is linked. They get no Google Classroom share link.
 */
export function isAboutSite(uri: string, menu: MenuItem[]): boolean {
  return (
    sitePages(menu).some((page) => page.href === uri) ||
    LEGAL_PAGES.some((page) => page.href === uri) ||
    uri === '/politica-de-cookies/'
  );
}

/**
 * The mythology's root category, by convention the hub's slug under
 * `/category/` (`/mitologia-griega/` → `/category/mitologia-griega/`).
 */
export function rootCategory(mythology: Mythology, categories: WPCategory[]): WPCategory | undefined {
  return categories.find((c) => c.uri === `/category${mythology.href}`);
}

/**
 * The mythology a URL belongs to: its hub, a section in its menu, an archive
 * in its category tree, or a page filed in that tree. First match in menu
 * order, for the rare page filed under two mythologies.
 */
export function mythologyOf(path: string, myths: Mythology[], categories: WPCategory[]): Mythology | undefined {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const root = (c: WPCategory): WPCategory => {
    let top = c;
    while (top.parentId && byId.has(top.parentId)) top = byId.get(top.parentId)!;
    return top;
  };

  return myths.find((myth) => {
    if (myth.href === path || myth.sections.some((s) => s.href === path)) return true;
    const mythRoot = rootCategory(myth, categories);
    return (
      mythRoot !== undefined &&
      categories.some((c) => (c.uri === path || c.pageUris.includes(path)) && root(c) === mythRoot)
    );
  });
}
