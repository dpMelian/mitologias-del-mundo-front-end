# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Headless front end for the "Mitologías del Mundo" site (https://mitologiasdelmundo.com): an Astro 5 static site that pulls page content from a WordPress backend over WPGraphQL. Site content is in Spanish.

The main idea of this project is to have more control over the design of "Mitologías del Mundo" which currently uses a WordPress theme

## Commands

- `npm run dev`: dev server at `localhost:4321`
- `npm run build`: static build to `./dist/`
- `npm run preview`: serve the built site
- `npx astro check`: type-check `.astro`/`.ts` files. It needs `@astrojs/check`, which is not installed yet.
- `npx shadcn@latest add <component>`: add a shadcn/ui component (config in `components.json`)

There are no lint or test scripts.

## Environment

`.env` must define `WP_DOMAIN`, the WordPress origin with no trailing slash. The GraphQL endpoint is `${WP_DOMAIN}/graphql`. Data is fetched at build time and in dev, so both fail without a reachable WordPress instance.

## Architecture

**Data flow:** WordPress (WPGraphQL plus a blocks plugin that exposes `blocks { name originalContent dynamicContent }`) → `graphql-request` → Astro pages at build time. The site uses SSG only: no adapter, no server endpoints.

- [src/lib/wp.ts](src/lib/wp.ts) is the only place that talks to WordPress. It contains:
  - `getAllPages()`, which follows the pagination cursor through all pages. WPGraphQL silently caps `first` at 100, so never fetch in a single request. There are about 118 pages, all with flat URIs (`/slug/`).
  - `getFrontPage()`.
  - `rewriteInternalLinks()`, which turns absolute `https://mitologiasdelmundo.com/...` hrefs into root-relative ones but leaves `/wp-content/` and `/wp-includes/` assets on WordPress.
- [src/lib/content.ts](src/lib/content.ts) `prepareContent()` is the final pass over all WordPress HTML before `set:html` (BlockRenderer calls it). It runs `rewriteInternalLinks()`, then fixes the markup: external links get `target="_blank"`, `rel="noopener noreferrer"` and a hidden "(se abre en una pestaña nueva)" note (CSS adds an arrow icon), empty links are dropped, a list nested directly in a list moves into the previous item, header-less tables get a `<thead>` with `scope="col"` and a focusable, labelled scroll region, and the hand-written tables of contents become `<nav>` with orphan `<li>` runs wrapped in `<ol>`.
- [src/types/wp.ts](src/types/wp.ts) defines `WPPage` and `WPBlock`. `seo` is typed but not queried yet; it would need Yoast/WPGraphQL SEO.
- [src/pages/[slug].astro](src/pages/[slug].astro) generates one route per page slug and skips the page where `isFrontPage` is true. [src/pages/index.astro](src/pages/index.astro) renders the front page.
- [src/layouts/Layout.astro](src/layouts/Layout.astro) is the shared HTML shell. It sets `lang="es"`, loads the font and global CSS, and renders Header, `<main>` and Footer. Pages pass `title`, `description` and `canonical`.
- [src/components/BlockRenderer.astro](src/components/BlockRenderer.astro) is the core of the rendering. It maps Gutenberg block names to output. Most blocks inject the WordPress HTML with `<Fragment set:html>`: `originalContent` for static blocks, `dynamicContent` for server-rendered ones. The HTML has no wrapper element, so sibling relationships match the live site: the `core/html` collapsible on `/maat/` relies on its inline script toggling the button's `nextElementSibling`. Unknown blocks render nothing and log a warning in dev. **To support a new Gutenberg block, add a `case` here.** Structural CSS for block markup is scoped to `.wp-content` in `global.css`.
- Block counts across all pages: paragraph 882, heading 471, image 135, list 97, `fooplugins/foogallery` 54, spacer 39, separator 14, html 7, verse 5, quote 3, and one each of gallery, table, shortcode (the Contact Form 7 form on `/contacto/`, **not rendered yet**), `core/freeform` (classic-editor privacy policy, run through `lib/wpautop.ts`), and `complianz/document` (cookie policy). The `core/html` blocks are tables of contents (`.tabladecontenidos`), the `/maat/` collapsible, and hand-written JSON-LD on `/zeus/` and `/satiro/`; keep all three working. FooGallery's `dynamicContent` depends on its own JavaScript (images carry `data-src-fg` with a blank SVG `src`), so it is never passed through. Instead:
  - [src/lib/foogallery.ts](src/lib/foogallery.ts) parses the tiles.
  - `resolveGalleries()` in `wp.ts` sets `block.gallery`. Each tile gets its label from the linked page's title (captions are all caps), and its image is the full-size attachment from a batched `mediaItems` query, falling back to the 150px thumbnail.
  - [GalleryGrid.astro](src/components/GalleryGrid.astro) renders the cards.
- `getAllPages()` is memoized: once per production build, and with a 60s TTL in dev. `getFrontPage()` reads from the same data.
- `resolveImages()` in `wp.ts` uses [src/lib/images.ts](src/lib/images.ts) to add `srcset`, `sizes`, intrinsic `width`/`height`, `decoding` and lazy `loading` to `core/image` HTML. It mirrors what WordPress adds to `the_content`, which the saved block markup lacks. The first image on each page stays eager.
- Category archives: `getAllCategories()` returns each category with its page URIs (categories are attached to pages). [src/pages/category/[...path].astro](src/pages/category/[...path].astro) builds the 23 non-empty archives at their WordPress URLs, which appear in the live category sitemap. [src/lib/archive.ts](src/lib/archive.ts) builds the cards: the image comes from the page's FooGallery tile, else its first content image, and the excerpt from the first paragraph. It also builds breadcrumbs (the page's deepest category chain). WordPress paginates archives at `/page/N/`; this build lists everything on one page, so those URLs need 301s at deploy. Posts (one so far, `/mitologia-videojuegos/`) are not built yet.
- `toLocalPath()` adds a trailing slash to internal page paths so they match the canonical form (`/zeus/`). Keep URL output identical to the live site; existing SEO depends on it.
- `getPrimaryMenu()` in `wp.ts` returns the primary nav ("categorías", location `PRIMARY`) as a `MenuItem` tree with root-relative hrefs. [Header.astro](src/components/Header.astro) renders it as `<details>` mega-panels on desktop (`lg+`) and accordions behind a toggle on mobile. A `js` class on `<html>` hides the mobile nav only when JS runs. The footer and the home page hero also read it. Five menu items point to `/category/...` archives, which this build doesn't generate yet.

**UI stack:** Tailwind v4 through the `@tailwindcss/vite` plugin. There is no `tailwind.config`, and the theme lives in [src/styles/global.css](src/styles/global.css) (`@theme` plus CSS variables). The palette is paper (`--paper`/`bg-background`), ink (`--ink`, also `--border`), a gold accent (`--main`) and a blue `--link`; borders are 2px ink with hard `shadow-shadow` offsets. Interactive cards and buttons use the `press` utility (defined with `@utility` in `global.css`): border, hard shadow, and a press-in on hover and tap, on one easing curve (`--ease`, `--duration-press`). Use it instead of hand-written `transition-all hover:translate-*` stacks, and set `--press-shadow` to recolour the shadow. Headings and UI labels use weight 600 (`font-heading`, `font-semibold`), and labels are sentence case, never uppercase with wide letter spacing. Fonts: Atkinson Hyperlegible Next (`font-sans`, body) and Fraunces (`font-serif`, headings), both imported in `Layout.astro`. Article text is capped at `--measure` (42rem) and galleries/tables at `--wide` (64rem), applied to direct children of `.wp-content`. Prose list styles skip lists with `role="list"`. Scoped `<style>` blocks use `@reference "../styles/global.css"`, and they don't reach SVGs from lucide React components, so style those with Tailwind classes. shadcn/ui ("new-york" style) React components live in `src/components/ui/`. Dark mode: `.dark` on `<html>` is set before first paint by the inline script in `Layout.astro` (stored `localStorage.theme`, else the OS preference) and toggled from the header. Theme the site chrome with the `--brand-bar` and `--chrome` tokens, never hard-coded `ink`/`paper`, and put `text-ink` on anything with a `bg-main` background. The logo (`public/logo.png`) and phoenix (`public/phoenix.png`) are alpha masks used through the `.site-logo` and `.phoenix-mark` classes, and they take `currentColor`. The `@/*` path alias maps to `src/*`.

**Accessibility** is a first-class goal (WCAG 2.2 AA). The checks run so far: axe-core on representative pages in both themes at 1280px and 360px, all passing, plus a scan of the built HTML for alt text, heading order and link names. Rules to keep:
- Focus rings use `--ring`. Ink on the ink chrome would vanish, so `.on-chrome` (nav bar, footer) switches it to gold and light panels inside reset it with `--ring: var(--ring-surface)`.
- Card grids whose cards hold more than a title use the stretched-link pattern (`.card-stretch` on the card, `.card-stretch-link` on the title link), so the link name stays the title. Images inside a link that already has a text label get `alt=""`.
- Repeated link text gets a `sr-only` suffix ("Ver más: Mitos griegos"), and decorative arrows are `aria-hidden`.
- The mega menu closes when focus leaves it, and Escape closes panels and the mobile menu. Never let a panel cover the focused element.
- `prefers-reduced-motion` turns transitions off, and `forced-colors` repaints the masked logo and icons.
- Anything that only works with JS is hidden without it (`html:not(.js)`), and content it hides stays visible without JS.

React components used in `.astro` files are rendered as static HTML with no `client:*` directive. Add one if a component needs interactivity.

Neobrutalism is the main style of this redesign with a focus on readability as the site is mainly an informational website. Examples of what I am looking for are:

- https://www.nhs.uk/
- https://fireship.dev/
- https://lastbook.org/

**Considerations** The current site uses AdSense and it is absolutely necessary that this feature remains in the redesign. The site uses several WordPress plugins, the most important one being FooGallery as it serves as the main way to interconnect pages. Explore the existing site as much as necessary.
