/**
 * Google AdSense. The live WordPress site loads it through Site Kit as Auto
 * ads only (Google picks where ads go). Here the site picks: manual ad units
 * between an article's sections and after it (AdSlot.astro), so ads never
 * land in the header, the home hero or the middle of a paragraph. Whether
 * Auto ads may still add anything (anchor or vignette ads, say) is set in
 * AdSense itself (Anuncios › Por sitio), not in code.
 *
 * Only builds for the live site load AdSense: `astro build` with
 * `DEPLOY_ENV=production`, which CI sets for the production deploy. Everywhere
 * else (`astro dev`, a local build, staging and branch previews) every slot is
 * a labelled placeholder of the reserved size, so placements can be checked
 * without requesting ads (and without clicking your own ads by accident), and
 * AdSense never sees a host it has not approved. `npm run check` fails a
 * production build without the tag, and any other build with it.
 *
 * Consent: the AdSense tag also serves Google's own consent message (AdSense ›
 * Privacidad y mensajes, a Google-certified CMP on IAB TCF v2.2), which the
 * live site already uses. Google requires a certified CMP for ads shown in the
 * EEA, the UK and Switzerland. Keep that message published in AdSense: this
 * site has no other consent banner (Complianz was a WordPress plugin).
 */
import { blockWords } from '@/lib/reading';
import type { WPBlock } from '@/types/wp';

/** The publisher ID. `public/ads.txt` names the same account: keep them in step. */
export const ADSENSE_CLIENT = 'ca-pub-8972849522737193';

/**
 * True in builds for the live site, the only ones that load AdSense. Opt-in,
 * so a build made anywhere else can't put Google's tag on another host. Google
 * Analytics follows it too (lib/analytics.ts).
 */
export const ADS_LIVE = import.meta.env.PROD && import.meta.env.DEPLOY_ENV === 'production';

/**
 * - `in-article`: Google's in-article format (fluid, sized to the column).
 * - `display`: a responsive display unit.
 */
type AdFormat = 'in-article' | 'display';

interface AdUnit {
  /**
   * The ad unit's `data-ad-slot` number, from AdSense › Anuncios › Por
   * bloque de anuncios. Empty until the unit is created; an empty slot
   * renders nothing in production (and a placeholder in dev).
   */
  slot: string;
  format: AdFormat;
}

/** Where ads go. Each placement is one ad unit in AdSense, so its earnings show separately. */
export const AD_UNITS = {
  /** Between the sections of a long article (see `adBreaks()`). */
  'in-article': { slot: '', format: 'in-article' },
  /** After the article and its "Para seguir leyendo" list, before "Más en". */
  'article-end': { slot: '', format: 'display' },
} satisfies Record<string, AdUnit>;

export type AdPlacement = keyof typeof AD_UNITS;

/** Text before the first in-article ad, so it never interrupts the opening. */
const FIRST_AD_AFTER = 150;
/** Text between in-article ads. */
const WORDS_BETWEEN_ADS = 500;
/** Text still to come after an in-article ad, so one never sits just above the end-of-article ad. */
const MIN_WORDS_AFTER = 150;
/** At most this many in-article ads, however long the article. */
const MAX_IN_ARTICLE = 3;

/**
 * Indexes of the blocks to put an in-article ad before. Ads go only at a
 * section break (before an h2), once enough text has been read since the
 * start or the last ad, and only while enough text follows. Half the articles
 * have under 290 words, and an article under 300 gets none, just the ad at its
 * end; the longest (Perseo, Jasón) get up to three.
 */
export function adBreaks(blocks: WPBlock[]): Set<number> {
  const words = blocks.map(blockWords);
  let remaining = words.reduce((sum, n) => sum + n, 0);
  let sinceLast = 0;
  const breaks = new Set<number>();

  blocks.forEach((block, i) => {
    const isSection = block.name === 'core/heading' && block.originalContent?.includes('<h2');
    const needed = breaks.size === 0 ? FIRST_AD_AFTER : WORDS_BETWEEN_ADS;
    if (isSection && breaks.size < MAX_IN_ARTICLE && sinceLast >= needed && remaining >= MIN_WORDS_AFTER) {
      breaks.add(i);
      sinceLast = 0;
    }
    sinceLast += words[i];
    remaining -= words[i];
  });
  return breaks;
}
