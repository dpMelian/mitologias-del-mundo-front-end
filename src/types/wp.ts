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
  /** URIs of the pages in this category (not its children), newest first. */
  pageUris: string[];
}

/** A page summarised for listings (category archives). */
export interface PageCard {
  href: string;
  /** HTML-encoded, as WordPress returns titles. */
  title: string;
  /** Plain text. */
  excerpt: string;
  image: WPImage | null;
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

export interface WPPage {
  id: string;
  title: string;
  slug: string;
  uri: string;
  isFrontPage: boolean;
  blocks: WPBlock[];
  /** Not queried yet: requires an SEO plugin exposed to WPGraphQL. */
  seo?: WPPageSEO;
}
