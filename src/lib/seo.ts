/**
 * What search engines and social networks read: titles, descriptions and the
 * share image. The live site wrote these with All in One SEO, which WPGraphQL
 * doesn't expose, so they are rebuilt here to match its output: "<title> -
 * Mitologías del mundo", a description from the first paragraph, and the
 * home page's own title and description, copied from the live site.
 */
import { parse } from 'node-html-parser';
import type { Crumb } from '@/types/wp';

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

/** Text for XML (the sitemap and the feed), in elements or attributes. */
export function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

/**
 * The live site's "Síguenos en las redes" widget (a custom HTML widget, which
 * WPGraphQL doesn't expose). The footer lists these, and the structured data
 * names them as the publisher's profiles (`sameAs`).
 */
export const SOCIAL_PROFILES = [
  { network: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/mitologiasdelmundo' },
  { network: 'x', label: 'X (Twitter)', href: 'https://x.com/MitologiasMundo' },
] as const;

/** The WordPress tagline, which All in One SEO gave the site and its publisher. */
export const SITE_TAGLINE = 'Mitologías de civilizaciones de la historia';

/** What a page tells `structuredData()` beyond its title and description. */
export interface PageSchema {
  /** Archives and listings are `CollectionPage`; everything else is a `WebPage`. */
  type?: 'WebPage' | 'CollectionPage';
  /**
   * The trail above the page, from Inicio, as the visible breadcrumbs show it.
   * The page itself is added at the end. Defaults to Inicio alone.
   */
  crumbs?: Crumb[];
  /** Blog posts: the page's main entity is a `BlogPosting` with these. */
  post?: { published: string; author: string | null };
}

export interface StructuredPage extends PageSchema {
  /** Absolute canonical URL. */
  url: string;
  /** The document title, site name included, as in `<title>`. */
  title: string;
  /** The heading: the title without the site name. */
  headline: string;
  description?: string;
  /** Absolute URL of the page's own image, if it has one. */
  image?: { src: string; width: number | null; height: number | null } | null;
  /** Last edit, WordPress format. */
  modified?: string;
  /** The home page has no breadcrumbs. */
  home?: boolean;
}

/**
 * Structured data (JSON-LD, schema.org) for search engines: one graph per
 * page, as All in One SEO wrote it on the live site, with the site, its
 * publisher, the page, its breadcrumbs and, on blog posts, the post. Nodes
 * link by `@id`, so each page repeats the site and publisher with the same
 * ids. Written from our own data, not copied: the live breadcrumbs stop at
 * Inicio (and on some pages name "404 - Page Not Found"), where these follow
 * the visible trail through the categories.
 *
 * WordPress dates have no offset (the site's time zone), which ISO 8601
 * allows; search engines then read them in the site's time zone.
 */
export function structuredData(page: StructuredPage, site: URL): Record<string, unknown> {
  const abs = (path: string) => new URL(path, site).href;
  const home = abs('/');
  const ids = {
    website: `${home}#website`,
    organization: `${home}#organization`,
    logo: `${home}#logo`,
    webpage: `${page.url}#webpage`,
    breadcrumb: `${page.url}#breadcrumb`,
    post: `${page.url}#blogposting`,
  };
  const language = 'es';
  const image = page.image && {
    '@type': 'ImageObject',
    url: page.image.src,
    ...(page.image.width && { width: page.image.width }),
    ...(page.image.height && { height: page.image.height }),
  };

  const website = {
    '@type': 'WebSite',
    '@id': ids.website,
    url: home,
    name: SITE_NAME,
    description: SITE_TAGLINE,
    inLanguage: language,
    publisher: { '@id': ids.organization },
  };

  // The site icon, the phoenix on navy: square, as search engines prefer a logo.
  const organization = {
    '@type': 'Organization',
    '@id': ids.organization,
    name: SITE_NAME,
    description: SITE_TAGLINE,
    url: home,
    logo: {
      '@type': 'ImageObject',
      '@id': ids.logo,
      url: abs(FALLBACK_IMAGE.path),
      width: FALLBACK_IMAGE.width,
      height: FALLBACK_IMAGE.height,
    },
    image: { '@id': ids.logo },
    sameAs: SOCIAL_PROFILES.map((profile) => profile.href),
  };

  const trail = page.home
    ? []
    : [...(page.crumbs?.length ? page.crumbs : [{ label: 'Inicio', href: '/' }]), { label: page.headline, href: page.url }];
  const breadcrumb = trail.length > 1 && {
    '@type': 'BreadcrumbList',
    '@id': ids.breadcrumb,
    itemListElement: trail.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: plainText(crumb.label),
      item: abs(crumb.href),
    })),
  };

  const webpage = {
    '@type': page.type ?? 'WebPage',
    '@id': ids.webpage,
    url: page.url,
    name: page.title,
    ...(page.description && { description: page.description }),
    inLanguage: language,
    isPartOf: { '@id': ids.website },
    ...(breadcrumb && { breadcrumb: { '@id': ids.breadcrumb } }),
    ...(image && { primaryImageOfPage: image }),
    ...(page.post && { datePublished: page.post.published }),
    ...(page.modified && { dateModified: page.modified }),
    ...(page.post && { mainEntity: { '@id': ids.post } }),
  };

  const post = page.post && {
    '@type': 'BlogPosting',
    '@id': ids.post,
    headline: page.headline,
    ...(page.description && { description: page.description }),
    ...(image && { image }),
    datePublished: page.post.published,
    ...(page.modified && { dateModified: page.modified }),
    ...(page.post.author && { author: { '@type': 'Person', name: page.post.author } }),
    publisher: { '@id': ids.organization },
    mainEntityOfPage: { '@id': ids.webpage },
    inLanguage: language,
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [website, organization, webpage, breadcrumb, post].filter(Boolean),
  };
}

/** JSON for a `<script>` element: `<` escaped, so no string in it can close the element. */
export function scriptJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
