import type { GalleryItem, MenuItem, WPCategory, WPEntry, WPImage, WPPage, WPPost } from '@/types/wp';
import { GraphQLClient } from 'graphql-request';
import { parseFooGallery } from './foogallery';
import { attachmentIds, enhanceImages } from './images';
import { addHeadingIds } from './outline';

const WP_DOMAIN: string = import.meta.env.WP_DOMAIN;

if (!WP_DOMAIN) {
  throw new Error('WP_DOMAIN is not set. Add it to .env (e.g. WP_DOMAIN=https://example.com).');
}

// The endpoint only answers authenticated requests: a subscriber account with
// an application password, sent as HTTP Basic auth. These are build-time only
// (no PUBLIC_ prefix), so they never reach the browser.
const WP_USER: string = import.meta.env.WP_USER;
const WP_APP_PASSWORD: string = import.meta.env.WP_APP_PASSWORD;

if (!WP_USER || !WP_APP_PASSWORD) {
  throw new Error(
    'WP_USER and WP_APP_PASSWORD must be set in .env (the subscriber account and its application password).',
  );
}

const client = new GraphQLClient(`${WP_DOMAIN}/graphql`, {
  headers: {
    Authorization: `Basic ${btoa(`${WP_USER}:${WP_APP_PASSWORD}`)}`,
  },
});

const PAGE_FIELDS = /* GraphQL */ `
  fragment PageFields on Page {
    id
    title
    slug
    uri
    isFrontPage
    modified
    blocks {
      name
      originalContent
      dynamicContent
    }
  }
`;

interface Connection<T> {
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  nodes: T[];
}

/**
 * WPGraphQL caps `first` at 100 regardless of the requested value, so every
 * list query has to page through with cursors.
 */
async function fetchAll<T>(
  query: string,
  pick: (data: any) => Connection<T>,
  variables: Record<string, unknown> = {},
): Promise<T[]> {
  const results: T[] = [];
  let after: string | null = null;

  do {
    const connection: Connection<T> = pick(await client.request(query, { ...variables, after }));
    results.push(...connection.nodes);
    after = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
  } while (after);

  return results;
}

/** In dev, cached data expires so WordPress edits show up without a restart. */
const DEV_CACHE_TTL_MS = 60_000;

interface SiteContent {
  pages: WPPage[];
  /** Newest first. */
  posts: WPPost[];
  /** Pages, then posts. One array per fetch, so callers can cache on its identity. */
  entries: WPEntry[];
}

let contentCache: { promise: Promise<SiteContent>; at: number } | undefined;

/**
 * Fetches every published page and blog post, with FooGallery blocks resolved
 * into `gallery`. Memoized so all routes share one fetch: for the whole build
 * in production, for `DEV_CACHE_TTL_MS` in dev.
 */
function getContent(): Promise<SiteContent> {
  const expired = import.meta.env.DEV && contentCache && Date.now() - contentCache.at > DEV_CACHE_TTL_MS;

  if (!contentCache || expired) {
    const promise = loadContent();
    contentCache = { promise, at: Date.now() };
    // Don't cache failures (e.g. WordPress briefly unreachable).
    promise.catch(() => {
      if (contentCache?.promise === promise) contentCache = undefined;
    });
  }

  return contentCache.promise;
}

export async function getAllPages(): Promise<WPPage[]> {
  return (await getContent()).pages;
}

/** Blog posts, newest first. */
export async function getAllPosts(): Promise<WPPost[]> {
  return (await getContent()).posts;
}

/** Pages and posts together, for anything that looks entries up by URI (category archives, cards). */
export async function getAllEntries(): Promise<WPEntry[]> {
  return (await getContent()).entries;
}

export async function getFrontPage(): Promise<WPPage> {
  const front = (await getAllPages()).find((page) => page.isFrontPage);
  if (!front) throw new Error('WordPress has no page marked as the front page.');
  return front;
}

interface WPPostNode extends Omit<WPPost, 'author'> {
  author: { node: { name: string } } | null;
}

async function loadContent(): Promise<SiteContent> {
  const [pages, postNodes] = await Promise.all([
    fetchAll<WPPage>(
      `
        ${PAGE_FIELDS}
        query AllPages($after: String) {
          pages(first: 100, after: $after) {
            pageInfo { hasNextPage endCursor }
            nodes { ...PageFields }
          }
        }
      `,
      (data) => data.pages,
    ),
    fetchAll<WPPostNode>(
      `
        query AllPosts($after: String) {
          posts(first: 100, after: $after, where: { orderby: { field: DATE, order: DESC } }) {
            pageInfo { hasNextPage endCursor }
            nodes {
              id
              title
              slug
              uri
              date
              dateGmt
              guid
              modified
              author { node { name } }
              blocks {
                name
                originalContent
                dynamicContent
              }
            }
          }
        }
      `,
      (data) => data.posts,
    ),
  ]);

  const posts: WPPost[] = postNodes.map(({ author, ...post }) => ({ ...post, author: author?.node.name ?? null }));
  const entries: WPEntry[] = [...pages, ...posts];

  // Galleries in either kind may link to the other, so both are resolved together.
  await Promise.all([resolveGalleries(entries), resolveImages(entries)]);
  addHeadingIds(entries);
  return { pages, posts, entries };
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

interface WPCategoryNode extends Omit<WPCategory, 'pageUris'> {
  contentNodes: { nodes: { uri: string }[] };
}

let categoriesCache: Promise<WPCategory[]> | undefined;

/**
 * Every category with the URIs of its pages and posts. The largest category
 * has ~50 entries, well under the 100-node cap, so `contentNodes` isn't
 * paginated; the check below fails the build if that stops being true.
 */
export function getAllCategories(): Promise<WPCategory[]> {
  categoriesCache ??= loadCategories().catch((error) => {
    categoriesCache = undefined;
    throw error;
  });
  return categoriesCache;
}

async function loadCategories(): Promise<WPCategory[]> {
  const nodes = await fetchAll<WPCategoryNode>(
    `
      query Categories($after: String) {
        categories(first: 100, after: $after) {
          pageInfo { hasNextPage endCursor }
          nodes {
            id
            name
            slug
            uri
            parentId
            description
            contentNodes(first: 100, where: { contentTypes: [PAGE, POST] }) {
              nodes { uri }
            }
          }
        }
      }
    `,
    (data) => data.categories,
  );

  return nodes.map(({ contentNodes, ...category }) => {
    if (contentNodes.nodes.length >= 100) {
      throw new Error(`Category "${category.slug}" has 100+ pages; paginate contentNodes in getAllCategories().`);
    }
    return { ...category, pageUris: contentNodes.nodes.map((node) => node.uri) };
  });
}

// ---------------------------------------------------------------------------
// Menus
// ---------------------------------------------------------------------------

interface WPMenuItemNode {
  id: string;
  parentId: string | null;
  label: string;
  url: string;
}

let menuCache: Promise<MenuItem[]> | undefined;

/**
 * The primary nav ("categorías", location PRIMARY) as a tree. Menu items come
 * back flat and in menu order; `parentId` links them up. Fetched once per
 * build (and per dev server run).
 */
export function getPrimaryMenu(): Promise<MenuItem[]> {
  menuCache ??= loadPrimaryMenu().catch((error) => {
    menuCache = undefined;
    throw error;
  });
  return menuCache;
}

async function loadPrimaryMenu(): Promise<MenuItem[]> {
  const nodes = await fetchAll<WPMenuItemNode>(
    `
      query PrimaryMenu($after: String) {
        menuItems(first: 100, after: $after, where: { location: PRIMARY }) {
          pageInfo { hasNextPage endCursor }
          nodes { id parentId label url }
        }
      }
    `,
    (data) => data.menuItems,
  );

  const byId = new Map<string, MenuItem>();
  const roots: MenuItem[] = [];

  for (const node of nodes) {
    byId.set(node.id, { label: node.label, href: toLocalPath(node.url), children: [] });
  }
  for (const node of nodes) {
    const item = byId.get(node.id)!;
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    (parent ? parent.children : roots).push(item);
  }

  return roots;
}

// ---------------------------------------------------------------------------
// FooGallery
// ---------------------------------------------------------------------------

interface WPMediaNode {
  databaseId: number;
  sourceUrl: string;
  srcSet: string | null;
  /** srcset anchored on the LARGE size, which is what content images use. */
  contentSrcSet: string | null;
  altText: string | null;
  mediaDetails: { width: number | null; height: number | null } | null;
}

async function getMediaItems(ids: number[]): Promise<Map<number, WPMediaNode>> {
  const media = new Map<number, WPMediaNode>();
  const BATCH = 100;

  for (let i = 0; i < ids.length; i += BATCH) {
    const nodes = await fetchAll<WPMediaNode>(
      `
        query Media($ids: [ID], $after: String) {
          mediaItems(first: 100, after: $after, where: { in: $ids }) {
            pageInfo { hasNextPage endCursor }
            nodes {
              databaseId
              sourceUrl
              srcSet(size: MEDIUM_LARGE)
              contentSrcSet: srcSet(size: LARGE)
              altText
              mediaDetails { width height }
            }
          }
        }
      `,
      (data) => data.mediaItems,
      { ids: ids.slice(i, i + BATCH) },
    );
    for (const node of nodes) media.set(node.databaseId, node);
  }

  return media;
}

/**
 * Replaces each FooGallery block's raw HTML with structured `gallery` items:
 * links become root-relative, labels come from the linked page's title, and
 * images use the full-size attachment (with srcset) instead of the 150px crop.
 */
async function resolveGalleries(pages: WPEntry[]): Promise<void> {
  const galleryBlocks = pages.flatMap((page) =>
    page.blocks.filter((block) => block.name === 'fooplugins/foogallery'),
  );
  if (galleryBlocks.length === 0) return;

  const rawByBlock = new Map(galleryBlocks.map((block) => [block, parseFooGallery(block.dynamicContent)]));
  const attachmentIds = [
    ...new Set([...rawByBlock.values()].flat().flatMap((item) => item.attachmentId ?? [])),
  ];
  const media = await getMediaItems(attachmentIds);
  const titleByUri = new Map(pages.map((page) => [page.uri, page.title]));

  for (const [block, rawItems] of rawByBlock) {
    block.gallery = rawItems.map((item): GalleryItem => {
      const href = toLocalPath(item.href);
      const node = item.attachmentId ? media.get(item.attachmentId) : undefined;

      const image: WPImage | null = node
        ? {
            src: node.sourceUrl,
            srcSet: node.srcSet,
            width: node.mediaDetails?.width ?? null,
            height: node.mediaDetails?.height ?? null,
            alt: item.alt || node.altText || '',
          }
        : item.thumbnail
          ? { src: item.thumbnail, srcSet: null, width: 150, height: 150, alt: item.alt }
          : null;

      return { href, label: titleByUri.get(href) ?? item.caption, image };
    });
  }
}

// ---------------------------------------------------------------------------
// Content images
// ---------------------------------------------------------------------------

/**
 * Adds srcset/sizes, intrinsic width/height and lazy loading to `core/image`
 * blocks (see `lib/images.ts`). The first image on each page stays eager
 * because it may be the largest contentful paint.
 */
async function resolveImages(pages: WPEntry[]): Promise<void> {
  const imageBlocks = (page: WPEntry) => page.blocks.filter((block) => block.name === 'core/image');
  const ids = [...new Set(pages.flatMap((page) => imageBlocks(page).flatMap((b) => attachmentIds(b.originalContent))))];
  if (ids.length === 0) return;

  const nodes = await getMediaItems(ids);
  const media = new Map(
    [...nodes].map(([id, node]) => [
      id,
      {
        sourceUrl: node.sourceUrl,
        srcSet: node.contentSrcSet,
        width: node.mediaDetails?.width ?? null,
        height: node.mediaDetails?.height ?? null,
      },
    ]),
  );

  for (const page of pages) {
    let seen = 0;
    const isFirst = () => seen++ === 0;
    for (const block of imageBlocks(page)) {
      if (block.originalContent) block.originalContent = enhanceImages(block.originalContent, media, isFirst);
    }
  }
}

// ---------------------------------------------------------------------------
// Contact form
// ---------------------------------------------------------------------------

/**
 * Where the browser posts the contact form: Contact Form 7's public endpoint.
 * The one WordPress request made by readers, not by the build. It follows
 * WP_DOMAIN, so it moves with WordPress.
 */
export function contactFormEndpoint(formId: string): string {
  return `${WP_DOMAIN.replace(/\/+$/, '')}/wp-json/contact-form-7/v1/contact-forms/${formId}/feedback`;
}

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

const SITE_ORIGINS = [WP_DOMAIN, 'https://mitologiasdelmundo.com', 'https://www.mitologiasdelmundo.com']
  .map((origin) => origin.replace(/\/+$/, ''))
  .filter((origin, i, all) => all.indexOf(origin) === i);

const ASSET_PATH = /^\/wp-(?:content|includes)\//;

/**
 * Turns an absolute URL on the WordPress site into a root-relative path so
 * navigation stays on this front end. Page paths get a trailing slash to match
 * the canonical URLs (`/zeus/`) and avoid a redirect hop. Asset URLs
 * (wp-content, wp-includes) and external URLs are returned unchanged.
 */
export function toLocalPath(url: string): string {
  // The prefix check matters: without it, any URL whose character at the
  // origin's length is "/" (e.g. https://www.behindthename.com/name/athena)
  // would be treated as internal.
  const origin = SITE_ORIGINS.find(
    (o) => url.startsWith(o) && (url.length === o.length || /^[/?#]/.test(url[o.length])),
  );
  if (!origin) return url;

  const rest = url.slice(origin.length) || '/';
  if (ASSET_PATH.test(rest)) return url;

  const [, path = '/', suffix = ''] = rest.match(/^([^?#]*)(.*)$/) ?? [];
  const isFile = /\.[a-z0-9]+$/i.test(path);
  const normalized = path === '' ? '/' : isFile || path.endsWith('/') ? path : `${path}/`;
  return normalized + suffix;
}

/**
 * True for http(s) URLs on another site. Absolute URLs to this site's own
 * WordPress assets (full-size images in wp-content) count as internal.
 */
export function isExternalUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  return !SITE_ORIGINS.some((o) => url.startsWith(o) && (url.length === o.length || /^[/?#]/.test(url[o.length])));
}

/** Applies `toLocalPath` to every `href` in a chunk of WordPress HTML. */
export function rewriteInternalLinks(html: string | null | undefined): string {
  if (!html) return '';
  return html.replace(/(href=["'])([^"']*)(["'])/g, (_m, open, url, close) => `${open}${toLocalPath(url)}${close}`);
}
