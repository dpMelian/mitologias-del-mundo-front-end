// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';

import pagefind from './src/integrations/pagefind';

// https://astro.build/config
export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
    // The search UI is only reached through a dynamic import on first use, so
    // Vite's dev scan misses it and re-optimizes mid-session; the import then
    // fails ("504 Outdated Optimize Dep"). Pre-bundling it at startup avoids that.
    optimizeDeps: {
      include: ['@pagefind/component-ui'],
    },
  },

  integrations: [react(), pagefind()]
});
