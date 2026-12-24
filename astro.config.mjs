// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import pagefind from './src/integrations/pagefind';

// https://astro.build/config
export default defineConfig({
  // The public address. Absolute URLs (the Google Classroom share links) are built from it.
  site: 'https://mitologiasdelmundo.com',

  // Astro 7's default ('jsx') drops the whitespace between elements, which
  // joins inline text ("por" and the author's name, breadcrumbs, labels) unless
  // every template adds {" "}. `true` collapses whitespace like Astro 5 did.
  compressHTML: true,

  vite: {
    plugins: [tailwindcss()],
    // The search UI and the home sky's animations (Anime.js) are only reached
    // through dynamic imports, so Vite's dev scan misses them and re-optimizes
    // mid-session; the import then fails ("504 Outdated Optimize Dep").
    // Pre-bundling them at startup avoids that.
    optimizeDeps: {
      include: ['@pagefind/component-ui', 'animejs', 'animejs/svg'],
    },
  },

  integrations: [pagefind()]
});
