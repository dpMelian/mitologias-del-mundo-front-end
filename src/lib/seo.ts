/**
 * What search engines and social networks read: titles, descriptions and the
 * share image. The live site wrote these with All in One SEO, which WPGraphQL
 * doesn't expose, so they are rebuilt here to match its output: "<title> -
 * Mitologías del mundo", a description from the first paragraph, and the
 * home page's own title and description, copied from the live site.
 */
import { parse } from 'node-html-parser';

export const SITE_NAME = 'Mitologías del mundo';

/** The home page's title and description in All in One SEO, kept for its search ranking. */
export const HOME_TITLE = '▷ Mitologías del Mundo | Principales Dioses y Leyendas';
export const HOME_DESCRIPTION =
  'Si te gusta la historia y las mitologías del mundo, ¡esta es tu web! Aquí encontrarás las leyendas e historias más interesantes y apasionantes que han sido inspiración de innumerables obras artísticas como películas, videojuegos, cuadros y mucho más.';

/** Search engines show about this much of a description. */
export const DESCRIPTION_LENGTH = 160;

/** WordPress titles are HTML-encoded ("Ra &#8211; el dios sol"); meta tags need plain text. */
export function plainText(html: string): string {
  return parse(html).text.trim();
}

/** "Zeus" → "Zeus - Mitologías del mundo", as All in One SEO wrote it. */
export function documentTitle(title: string): string {
  return `${plainText(title)} - ${SITE_NAME}`;
}

/**
 * The share image for pages without one of their own: the site icon, the
 * phoenix on navy. Square, so it goes with the small "summary" card.
 */
export const FALLBACK_IMAGE = { path: '/icon-512.png', width: 512, height: 512 };
