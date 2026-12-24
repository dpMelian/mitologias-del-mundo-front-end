import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import * as pagefind from 'pagefind';

/** URL path (and folder inside the build output) of the search index. */
const BUNDLE = 'pagefind';

/**
 * Markup that is indexed by default but only repeats what the page already
 * says elsewhere. Our own components opt out with `data-pagefind-ignore`; this
 * covers WordPress markup we don't control.
 */
const EXCLUDE = [
  // Hand-written tables of contents: repeat the headings, and make poor excerpts.
  '.tabladecontenidos',
];

const TYPES: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
};

/**
 * Site search with Pagefind. After `astro build`, indexes the HTML in the
 * output folder and writes the index to `/pagefind/`. Only pages that mark
 * their content with `data-pagefind-body` are indexed.
 *
 * In `astro dev` there is no build output, so the index from the last
 * `npm run build` is served instead. It reflects the content at that time.
 */
export default function pagefindIntegration(): AstroIntegration {
  let outDir = '';

  return {
    name: 'pagefind',
    hooks: {
      'astro:config:done': ({ config }) => {
        outDir = fileURLToPath(config.outDir);
      },

      'astro:server:setup': ({ server, logger }) => {
        const root = join(outDir, BUNDLE);
        if (!existsSync(root)) {
          logger.warn('No search index yet: run `npm run build` once to use search in dev.');
        }

        server.middlewares.use(`/${BUNDLE}`, async (req, res, next) => {
          const path = normalize(join(root, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)));
          if (!path.startsWith(root + sep)) return next();
          try {
            const body = await readFile(path);
            res.setHeader('Content-Type', TYPES[extname(path)] ?? 'application/octet-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.end(body);
          } catch {
            next();
          }
        });
      },

      'astro:build:done': async ({ dir, logger }) => {
        const site = fileURLToPath(dir);
        try {
          const { index, errors } = await pagefind.createIndex({ excludeSelectors: EXCLUDE });
          if (!index) throw new Error(errors.join('\n'));

          const added = await index.addDirectory({ path: site });
          if (added.errors.length) throw new Error(added.errors.join('\n'));

          const written = await index.writeFiles({ outputPath: join(site, BUNDLE) });
          if (written.errors.length) throw new Error(written.errors.join('\n'));

          logger.info(`Indexed ${added.page_count} pages for search.`);
        } finally {
          await pagefind.close();
        }
      },
    },
  };
}
