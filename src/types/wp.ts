export interface WPPageSEO {
  title?: string;
  metaDesc?: string;
  canonical?: string;
}

export interface WPImage {
  src: string;
  srcSet: string | null;
  width: number | null;
  height: number | null;
  alt: string;
}

/** A FooGallery tile, resolved against WordPress pages and media at build time. */
export interface GalleryItem {
  /** Root-relative link to the target page, e.g. `/zeus/`. */
  href: string;
  /** The target page's title (HTML-encoded, as WordPress returns it), or the tile caption as a fallback. */
  label: string;
  image: WPImage | null;
}

/** A post category. WordPress attaches these to pages on this site. */
export interface WPCategory {
  id: string;
  name: string;
  slug: string;
  /** e.g. `/category/mitologia-griega/deidades-griegas/titanes/` */
  uri: string;
  parentId: string | null;
  description: string | null;
  /**
   * URIs of the pages and blog posts filed in this category (not its
   * children), newest first. Only "Sin categoría" holds posts so far.
   */
  pageUris: string[];
}

/** A page or post summarised for listings (category archives, the blog). */
export interface PageCard {
  href: string;
  /** HTML-encoded, as WordPress returns titles. */
  title: string;
  /** Plain text. */
  excerpt: string;
  image: WPImage | null;
  /** Blog posts only: publication date, as in `WPPost.date`. */
  date?: string;
}

export interface Crumb {
  label: string;
  href: string;
}

/** A nav menu entry with root-relative `href` (via `toLocalPath`). */
export interface MenuItem {
  label: string;
  href: string;
  children: MenuItem[];
}

export interface WPBlock {
  name: string;
  originalContent: string | null;
  dynamicContent: string | null;
  /** Only set on `fooplugins/foogallery` blocks; filled in by `lib/wp.ts`. */
  gallery?: GalleryItem[];
}

/** What pages and blog posts share: everything the article template renders. */
export interface WPEntry {
  id: string;
  title: string;
  slug: string;
  /** e.g. `/zeus/`. Posts use the same flat form (`/mitologia-videojuegos/`). */
  uri: string;
  blocks: WPBlock[];
  /** Last edit, in the site's time zone with no offset, e.g. `2021-11-27T17:06:02`. */
  modified: string;
  /** Not queried yet: requires an SEO plugin exposed to WPGraphQL. */
  seo?: WPPageSEO;
}

export interface WPPage extends WPEntry {
  isFrontPage: boolean;
}

/** A blog post. */
export interface WPPost extends WPEntry {
  /** Publication date in the site's time zone, e.g. `2020-11-23T00:57:47`. */
  date: string;
  /** The same moment in UTC, e.g. `2020-11-22T23:57:47`, for the feed's `pubDate`. */
  dateGmt: string;
  /**
   * WordPress's permanent id for the post (`https://mitologiasdelmundo.com/?p=1883`).
   * The feed's `<guid>`, unchanged from the WordPress feed's, so feed readers
   * don't list old posts again after the move.
   */
  guid: string;
  /** The author's display name. */
  author: string | null;
}
