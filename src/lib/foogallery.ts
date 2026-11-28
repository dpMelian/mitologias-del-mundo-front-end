import { parse } from 'node-html-parser';

/** One tile of a FooGallery block, as extracted from its server-rendered HTML. */
export interface FooGalleryRawItem {
  href: string;
  /** Visible caption (FooGallery "caption description"), usually upper-case. */
  caption: string;
  alt: string;
  attachmentId: number | null;
  /** FooGallery's cropped 150×150 thumbnail, used as a fallback image. */
  thumbnail: string | null;
}

/**
 * Parses the `dynamicContent` of a `fooplugins/foogallery` block.
 *
 * FooGallery lazy-loads its images with its own JS (`data-src-fg` holds the
 * real URL, `src` is a blank SVG), so its HTML can't be rendered as-is.
 */
export function parseFooGallery(html: string | null | undefined): FooGalleryRawItem[] {
  if (!html) return [];

  return parse(html)
    .querySelectorAll('.fg-item a.fg-thumb')
    .map((anchor) => {
      const img = anchor.querySelector('img');
      const attachmentId = Number(anchor.getAttribute('data-attachment-id'));

      return {
        href: anchor.getAttribute('href') ?? '',
        caption: anchor.getAttribute('data-caption-desc') ?? '',
        alt: img?.getAttribute('alt') ?? '',
        attachmentId: Number.isFinite(attachmentId) && attachmentId > 0 ? attachmentId : null,
        thumbnail: img?.getAttribute('data-src-fg') ?? img?.getAttribute('src') ?? null,
      };
    })
    .filter((item) => item.href);
}
