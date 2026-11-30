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

export interface Mythology {
  /** e.g. "Mitología griega" */
  label: string;
  /** The hub page, e.g. `/mitologia-griega/`. */
  href: string;
  sections: MythologySection[];
}

/** Top-level menu entries with a submenu are the mythologies, in menu order. */
export function mythologies(menu: MenuItem[]): Mythology[] {
  return menu
    .filter((item) => item.children.length > 0)
    .map((item) => ({
      label: item.label,
      href: item.href,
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

/**
 * The mythology's root category, by convention the hub's slug under
 * `/category/` (`/mitologia-griega/` → `/category/mitologia-griega/`).
 */
export function rootCategory(mythology: Mythology, categories: WPCategory[]): WPCategory | undefined {
  return categories.find((c) => c.uri === `/category${mythology.href}`);
}
