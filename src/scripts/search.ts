/**
 * Pagefind's search UI (about 45 kB gzipped with its CSS), loaded the first
 * time a reader opens search; see Header.astro.
 */
import { getInstanceManager } from '@pagefind/component-ui';
import libraryCss from '@pagefind/component-ui/css?inline';
import themeCss from '@/styles/search.css?inline';

export type SearchModal = HTMLElement & { open(): void; close(): void; readonly isOpen: boolean };

// Plain CSS imports would be hoisted into a render-blocking <link> on every
// page, so the styles travel inside this chunk instead. Ours come second to win
// at equal specificity.
const style = document.createElement('style');
style.textContent = libraryCss + themeCss;
document.head.append(style);

/*
 * In the modal, Escape always closes it: the dialog handles the key before the
 * input could clear it. The input still labels its Escape hint "limpiar", and
 * because it registers first, that label wins. Relabel it to match.
 *
 * This must run before the elements render: changing strings afterwards
 * re-renders <pagefind-modal>, which then nests its old <dialog> in a new one.
 */
getInstanceManager().getInstance('default').setTranslations({ keyboard_clear: 'cerrar' });

/** Inserts the modal from its inert template; the elements upgrade on insertion. */
export function mountSearch(template: HTMLTemplateElement): SearchModal {
  const modal = template.content.firstElementChild!.cloneNode(true) as SearchModal;
  document.body.append(modal);
  return modal;
}
