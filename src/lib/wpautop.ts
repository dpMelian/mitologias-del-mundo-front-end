/**
 * Minimal port of WordPress's `wpautop()` for classic-editor (`core/freeform`)
 * content, which WPGraphQL returns raw: paragraphs separated by blank lines,
 * no `<p>` tags.
 *
 * - Blank lines separate paragraphs.
 * - Single newlines inside a paragraph become `<br>`.
 * - Chunks that already start with a block-level element are left as they are.
 */
const BLOCK_START =
  /^<(?:address|article|aside|blockquote|details|div|dl|fieldset|figure|footer|form|h[1-6]|header|hr|ol|p|pre|section|table|ul|script|style|!--)\b/i;

export function wpautop(text: string | null | undefined): string {
  if (!text) return '';

  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => (BLOCK_START.test(chunk) ? chunk : `<p>${chunk.replace(/\n/g, '<br>\n')}</p>`))
    .join('\n');
}
