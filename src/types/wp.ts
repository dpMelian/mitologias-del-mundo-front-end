export interface WPPageSEO {
  title?: string;
  metaDesc?: string;
  canonical?: string;
}

export interface WPBlock {
  name: string;
  originalContent: string | null;
  dynamicContent: string | null;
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
