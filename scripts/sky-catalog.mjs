/**
 * Writes src/data/stars.json, the stars of the home page sky (src/lib/sky.ts),
 * from the Yale Bright Star Catalogue, 5th revised edition (Hoffleit & Warren
 * 1991; CDS catalogue V/50), as mirrored by the Harvard-Smithsonian Center for
 * Astrophysics. The output is committed, so builds never need the network; run
 * this again only to change what it keeps:
 *
 *   node scripts/sky-catalog.mjs
 *
 * Each star is [HR number, right ascension (degrees, J2000), declination
 * (degrees, J2000), visual magnitude, B-V colour index or null], for every star
 * of magnitude 6.0 or brighter: about what the naked eye sees on a dark night.
 */
import { gunzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const SOURCE = 'http://tdc-www.harvard.edu/catalogs/ybsc5.gz';
const MAG_LIMIT = 6.0;
const OUT = new URL('../src/data/stars.json', import.meta.url);

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`${SOURCE}: HTTP ${response.status}`);
const text = gunzipSync(Buffer.from(await response.arrayBuffer())).toString('latin1');

// Fixed-width columns, from the catalogue's ReadMe (1-based, inclusive).
const field = (line, from, to) => line.slice(from - 1, to).trim();
const stars = [];
for (const line of text.split('\n')) {
  const hr = Number(field(line, 1, 4));
  const mag = field(line, 103, 107);
  const raH = field(line, 76, 77);
  // A few entries (novae, objects no longer considered stars) have no position.
  if (!hr || !mag || !raH) continue;
  if (Number(mag) > MAG_LIMIT) continue;
  const ra = (Number(raH) + Number(field(line, 78, 79)) / 60 + Number(field(line, 80, 83)) / 3600) * 15;
  const sign = field(line, 84, 84) === '-' ? -1 : 1;
  const dec = sign * (Number(field(line, 85, 86)) + Number(field(line, 87, 88)) / 60 + Number(field(line, 89, 90)) / 3600);
  const bv = field(line, 110, 114);
  stars.push([hr, +ra.toFixed(3), +dec.toFixed(3), Number(mag), bv === '' ? null : Number(bv)]);
}

writeFileSync(OUT, `[\n${stars.map((s) => JSON.stringify(s)).join(',\n')}\n]\n`);
console.log(`${stars.length} stars of magnitude ${MAG_LIMIT} or brighter written to ${OUT.pathname}`);
