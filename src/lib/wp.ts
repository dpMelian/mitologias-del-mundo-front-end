import type { WPPage } from '@/types/wp';
import { GraphQLClient } from 'graphql-request';

const WP_DOMAIN: string = import.meta.env.WP_DOMAIN;

if (!WP_DOMAIN) {
  throw new Error('WP_DOMAIN is not set. Add it to .env (e.g. WP_DOMAIN=https://example.com).');
}

const client = new GraphQLClient(`${WP_DOMAIN}/graphql`);

const PAGE_FIELDS = /* GraphQL */ `
  fragment PageFields on Page {
    id
    title
    slug
    uri
    isFrontPage
    blocks {
      name
      originalContent
      dynamicContent
    }
  }
`;

interface PagesConnection {
  pages: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: WPPage[];
  };
}

/**
 * Fetches every published page. WPGraphQL caps `first` at 100 regardless of the
 * requested value, so we page through with cursors.
 */
export async function getAllPages(): Promise<WPPage[]> {
  const pages: WPPage[] = [];
  let after: string | null = null;

  do {
    const data: PagesConnection = await client.request<PagesConnection>(
      `
        ${PAGE_FIELDS}
        query AllPages($after: String) {
          pages(first: 100, after: $after) {
            pageInfo { hasNextPage endCursor }
            nodes { ...PageFields }
          }
        }
      `,
      { after },
    );
    pages.push(...data.pages.nodes);
    after = data.pages.pageInfo.hasNextPage ? data.pages.pageInfo.endCursor : null;
  } while (after);

  return pages;
}

export async function getFrontPage(): Promise<WPPage> {
  const data = await client.request<{ page: WPPage | null }>(`
    ${PAGE_FIELDS}
    {
      page(id: "/", idType: URI) { ...PageFields }
    }
  `);

  if (!data.page) throw new Error('WordPress returned no front page for URI "/".');
  return data.page;
}

const SITE_ORIGINS = [WP_DOMAIN, 'https://mitologiasdelmundo.com', 'https://www.mitologiasdelmundo.com']
  .map((origin) => origin.replace(/\/+$/, ''))
  .filter((origin, i, all) => all.indexOf(origin) === i);

/**
 * Rewrites absolute links to the WordPress site into root-relative links so
 * navigation stays on this front end. Asset URLs (wp-content, wp-includes) are
 * left alone because they are still served by WordPress.
 */
export function rewriteInternalLinks(html: string | null | undefined): string {
  if (!html) return '';

  return SITE_ORIGINS.reduce((out, origin) => {
    const escaped = origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(href=["'])${escaped}(?!/wp-(?:content|includes)/)(/[^"']*)?(["'])`, 'g');
    return out.replace(pattern, (_m, open, path = '/', close) => `${open}${path}${close}`);
  }, html);
}
