/**
 * Responsive-image attributes for `core/image` block HTML.
 *
 * WordPress adds `srcset`, `sizes`, `loading` and `decoding` when it renders
 * `the_content`, but the saved block markup that WPGraphQL returns has none of
 * them. This puts them back so images match (or beat) the live site.
 */

export interface ImageMedia {
  sourceUrl: string;
  srcSet: string | null;
  width: number | null;
  height: number | null;
}

/** The `--measure` in global.css (43.75rem) in pixels: the widest any article block is displayed. Keep the two in sync. */
export const MEASURE_PX = 700;

/** Widest a content image is ever displayed. */
const MAX_DISPLAY_WIDTH = MEASURE_PX;

const IMG_TAG = /<img\b[^>]*>/gi;

export function attachmentIds(html: string | null | undefined): number[] {
  if (!html) return [];
  return [...html.matchAll(/\bwp-image-(\d+)\b/g)].map((m) => Number(m[1]));
}

function getAttr(tag: string, name: string): string | undefined {
  return tag.match(new RegExp(`\\s${name}=(["'])(.*?)\\1`, 'i'))?.[2];
}

function setAttr(tag: string, name: string, value: string): string {
  const escaped = value.replace(/"/g, '&quot;');
  if (getAttr(tag, name) !== undefined) {
    return tag.replace(new RegExp(`\\s${name}=(["']).*?\\1`, 'i'), ` ${name}="${escaped}"`);
  }
  return tag.replace(/\s*\/?>$/, (end) => ` ${name}="${escaped}"${end}`);
}

/** Pixel size of the file in `src`: from a `-300x200` suffix, else the attachment's full size. */
function intrinsicSize(src: string, media: ImageMedia): [number, number] | undefined {
  const suffix = src.match(/-(\d+)x(\d+)\.[a-z0-9]+(?:\?.*)?$/i);
  if (suffix) return [Number(suffix[1]), Number(suffix[2])];
  if (media.width && media.height) return [media.width, media.height];
  return undefined;
}

/**
 * Rewrites every `<img class="wp-image-N">` in `html`. `isFirst` decides
 * whether an image may be the page's LCP element, in which case it is not
 * lazy-loaded.
 */
export function enhanceImages(
  html: string,
  media: Map<number, ImageMedia>,
  isFirst: () => boolean,
): string {
  return html.replace(IMG_TAG, (tag) => {
    const id = Number(getAttr(tag, 'class')?.match(/\bwp-image-(\d+)\b/)?.[1]);
    const item = id ? media.get(id) : undefined;
    const src = getAttr(tag, 'src');

    if (!getAttr(tag, 'decoding')) tag = setAttr(tag, 'decoding', 'async');
    if (!isFirst() && !getAttr(tag, 'loading')) tag = setAttr(tag, 'loading', 'lazy');
    if (!item || !src) return tag;

    // Width and height reserve space before the image loads. Keep the ratio
    // of the file actually referenced; existing attributes win.
    const size = intrinsicSize(src, item);
    let width = Number(getAttr(tag, 'width')) || undefined;
    if (size && !width) {
      width = size[0];
      tag = setAttr(tag, 'width', String(size[0]));
      tag = setAttr(tag, 'height', String(size[1]));
    } else if (size && width && !getAttr(tag, 'height')) {
      tag = setAttr(tag, 'height', String(Math.round((width * size[1]) / size[0])));
    }

    // Only when the srcset lists the referenced file: then every candidate has
    // its aspect ratio (WordPress builds srcsets the same way).
    const srcPath = src.replace(/^https?:\/\/[^/]+/, '');
    if (item.srcSet?.includes(srcPath) && !getAttr(tag, 'srcset')) {
      // An inline `style="width:640px"` (resized in the editor) beats the attribute.
      const styled = Number(getAttr(tag, 'style')?.match(/(?:^|;)\s*width:\s*(\d+)px/i)?.[1]) || undefined;
      const display = Math.min(styled ?? width ?? MAX_DISPLAY_WIDTH, MAX_DISPLAY_WIDTH);
      tag = setAttr(tag, 'srcset', item.srcSet);
      tag = setAttr(tag, 'sizes', `(max-width: ${display}px) 100vw, ${display}px`);
    }

    return tag;
  });
}

/**
 * The smallest `srcset` candidate at least `minWidth` pixels wide, for small
 * thumbnails. Falls back to `src` when no candidate is wide enough.
 */
export function smallestSource(image: { src: string; srcSet: string | null }, minWidth: number): string {
  const candidates = (image.srcSet ?? '')
    .split(',')
    .map((candidate) => {
      const [url, descriptor = ''] = candidate.trim().split(/\s+/);
      return { url, width: Number.parseInt(descriptor, 10) };
    })
    .filter((c) => c.url && c.width >= minWidth)
    .sort((a, b) => a.width - b.width);
  return candidates[0]?.url ?? image.src;
}

/**
 * How much wider than its box an image is drawn when cropped with
 * `object-fit: cover`. A source wider than the box (width / height = `boxAspect`)
 * is scaled to the box height, so `sizes` and thumbnail picks must ask for a
 * file this many times the box width, or the crop is upscaled and blurry.
 * Unknown dimensions count as no crop.
 */
export function coverScale(image: { width: number | null; height: number | null }, boxAspect: number): number {
  if (!image.width || !image.height) return 1;
  return Math.max(1, image.width / image.height / boxAspect);
}
