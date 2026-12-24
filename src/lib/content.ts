/**
 * Final pass over WordPress block HTML before it is injected with `set:html`:
 * link rewriting plus accessibility repairs the saved markup can't be
 * trusted to have. Runs at build time only.
 */
import { type HTMLElement, parse } from 'node-html-parser';
import { isExternalUrl, rewriteInternalLinks } from './wp';

/** Announced after the text of every link that opens a new tab. */
export const NEW_TAB_NOTE = '(se abre en una pestaña nueva)';

/** Cheap pre-check so most paragraphs skip the parse. */
const NEEDS_PARSE = /<a\s|<table|<(?:ol|ul)\b[\s\S]*<\/li>\s*<(?:ol|ul)\b|tabladecontenidos/;

export function prepareContent(html: string | null | undefined): string {
  const rewritten = rewriteInternalLinks(html);
  if (!NEEDS_PARSE.test(rewritten)) return rewritten;

  const root = parse(rewritten, { comment: true });
  root.querySelectorAll('a').forEach(fixLink);
  root.querySelectorAll('ol, ul').forEach(fixNestedList);
  root.querySelectorAll('table').forEach(fixTable);
  root.querySelectorAll('.tabladecontenidos').forEach(fixTableOfContents);
  return root.toString();
}

/**
 * External links open in a new tab, which screen readers must announce
 * (WCAG 3.2.5). Links with no content at all (a stray empty <a> in a caption)
 * are dropped: they are focusable but have no name.
 */
function fixLink(a: HTMLElement) {
  const hasContent = a.text.trim() !== '' || a.querySelector('img, svg') !== null;
  if (!hasContent) {
    a.remove();
    return;
  }

  const href = a.getAttribute('href') ?? '';
  if (!isExternalUrl(href)) return;

  a.setAttribute('target', '_blank');
  const rel = new Set((a.getAttribute('rel') ?? '').split(/\s+/).filter(Boolean));
  rel.add('noopener');
  rel.add('noreferrer');
  a.setAttribute('rel', [...rel].join(' '));
  // Kept out of the search index, or it shows up in result excerpts.
  a.insertAdjacentHTML('beforeend', `<span class="sr-only" data-pagefind-ignore> ${NEW_TAB_NOTE}</span>`);
}

/**
 * Hand-written HTML sometimes nests a list directly in a list (`<ol><li/><ol/></ol>`),
 * which is invalid and breaks list semantics. Move it into the previous item.
 */
function fixNestedList(list: HTMLElement) {
  const parent = list.parentNode as HTMLElement | null;
  if (!parent || !['OL', 'UL'].includes(parent.tagName)) return;
  const previous = list.previousElementSibling;
  if (previous?.tagName !== 'LI') return;
  list.remove();
  previous.appendChild(list);
}

/**
 * Tables without header cells: the theme (and our CSS) presents the first row
 * as the header, so mark it up as one with column scope. Tables are also
 * made scrollable regions keyboard users can reach.
 */
function fixTable(table: HTMLElement) {
  if (!table.querySelector('th')) {
    const firstRow = table.querySelector('tr');
    if (firstRow) {
      for (const cell of firstRow.querySelectorAll('td')) {
        cell.tagName = 'th';
        cell.setAttribute('scope', 'col');
        // The <strong> wrappers only made the cells look like headers.
        const [only, ...rest] = cell.childNodes;
        if (rest.length === 0 && (only as HTMLElement | undefined)?.tagName === 'STRONG') {
          cell.set_content((only as HTMLElement).innerHTML);
        }
      }
      firstRow.remove();
      table.insertAdjacentHTML('afterbegin', `<thead>${firstRow.toString()}</thead>`);
    }
  }

  const wrapper = table.parentNode as HTMLElement | null;
  if (wrapper?.classList?.contains('wp-block-table')) {
    // Name the region by its caption, else by its columns ("Tabla: Interés amoroso, Transformaciones").
    const caption = wrapper.querySelector('figcaption')?.text.trim();
    const columns = table
      .querySelectorAll('thead th')
      .map((th) => th.text.trim())
      .filter(Boolean)
      .join(', ');
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('tabindex', '0');
    wrapper.setAttribute('aria-label', caption || (columns ? `Tabla: ${columns}` : 'Tabla'));
  }
}

/**
 * The hand-written table of contents is navigation; expose it as a landmark.
 * Some (/mitologia-egipcia/) have bare <li> items with no list around them:
 * wrap each run in an <ol> like the others.
 */
function fixTableOfContents(toc: HTMLElement) {
  let run: HTMLElement[] = [];
  const flush = () => {
    if (run.length === 0) return;
    const html = `<ol>${run.map((li) => li.toString()).join('')}</ol>`;
    run[0].insertAdjacentHTML('beforebegin', html);
    run.forEach((li) => li.remove());
    run = [];
  };
  for (const child of [...toc.childNodes]) {
    const el = child as HTMLElement;
    if (el.tagName === 'LI') run.push(el);
    else if (el.tagName) flush();
  }
  flush();

  const title = toc.querySelector('.titulo-tabla')?.text.trim() || 'Tabla de contenidos';
  toc.tagName = 'nav';
  toc.setAttribute('aria-label', title);
}
