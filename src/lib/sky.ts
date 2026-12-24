/**
 * The home page sky, "Un mismo cielo": the real stars around Orion, and the
 * figures different peoples drew with the same stars. The Greeks saw a hunter,
 * the Egyptians Osiris, the Swedes Frigg's distaff, parts of Japan a drum, and
 * this site draws its phoenix there (Meissa is the head, the belt and the
 * sword the body and tail, the club and the shield the raised wings).
 *
 * Everything is computed at build time: the stars come from the Yale Bright
 * Star Catalogue (src/data/stars.json, written by scripts/sky-catalog.mjs),
 * projected stereographically with east on the left and north up, as you see
 * the sky facing it. Components/Sky.astro renders the result as SVG, and
 * scripts/sky.ts animates it.
 *
 * Adding a reading for a mythology is optional (like its accent colour): add
 * an entry to READINGS with its hub URL, and it appears in menu order. Readings
 * of these stars exist for most cultures: the Maya three hearthstones (Alnitak,
 * Saiph, Rigel), the Inca storehouse in the Pleiades, Chinese Shen, the Maori
 * Tautoru... Keep each one to what sources support, and cite them above its
 * entry.
 */
import { PHOENIX_LANDMARKS, PHOENIX_PATHS } from '@/lib/phoenix';

/** [HR number, right ascension (°), declination (°), visual magnitude, B-V or null]. */
export type CatalogStar = [number, number, number, number, number | null];

/** A side to write a star's name on. */
export type LabelSide = 'left' | 'right' | 'above' | 'below';

export interface Reading {
  /** The mythology's hub URL, as in the menu; '' for the site's own phoenix. */
  hub: string;
  /** What these stars are in this reading, e.g. "Orión, el cazador". */
  title: string;
  text: string;
  link: { href: string; label: string };
  /** Chains of stars by HR number, each joined in order. They draw in this order too. */
  chains: number[][];
  /** Stars to name on the chart, and the side of the star the name goes on. */
  labels?: [number, string, LabelSide][];
  /** Stars to ring, for stars that matter on their own (Sirius, for Sopdet). */
  marks?: number[];
  /** Draw the logo's phoenix behind the lines, like a figure in an old star atlas. */
  atlas?: boolean;
}

/**
 * The readings, the site's phoenix first. Mythologies appear in menu order
 * (see Sky.astro), so the order here only matters for the phoenix.
 */
export const READINGS: Reading[] = [
  {
    hub: '',
    title: 'El fénix',
    text: 'Cada pueblo vio una historia distinta en estas estrellas. Nosotros vemos un fénix, el ave que renace de sus cenizas, como los mitos cada vez que alguien los cuenta.',
    link: { href: '/bennu/', label: 'Leer sobre el Bennu, el fénix egipcio' },
    atlas: true,
    chains: [
      // Head to tail: Meissa, ω, Alnilam, ι (the tip of the sword).
      [1879, 1934, 1903, 1899],
      // The left wing: Betelgeuse, then the club, μ, ξ and ν, curling in at the top.
      [1934, 2061, 2124, 2199, 2159],
      // The right wing: Bellatrix, then the shield, π3 to π1, 6, ο2, 11 and 15 Orionis.
      [1934, 1839, 1790, 1543, 1544, 1570, 1569, 1580, 1638, 1676],
      // The belt, across the body.
      [1948, 1903, 1852],
    ],
  },
  // Pseudo-Eratosthenes, Catasterismi 32 (after Hesiod): Orion boasts he will
  // kill every beast on earth, Gaia sends up a scorpion, and Zeus sets both in
  // the sky. Hyginus, De astronomia 2.26: "when Scorpion rises, Orion sets";
  // Aratus, Phaenomena 634-646, has Orion flee west as the Scorpion rises (there
  // Artemis sends it). Also Ovid, Fasti 5.493-544. Apollodorus, Bibliotheca
  // 1.4.3, calls him a giant born of Gaia. The site's /artemisa/ tells the same
  // version, with Gaia's scorpion.
  // The ancient texts draw no lines (Ptolemy's Almagest only places the stars
  // on the body), so the figure follows the IAU's Orion chart, drawn by
  // Sky & Telescope (Roger Sinnott and Rick Fienberg), CC BY 3.0: Wikimedia
  // Commons, File:Orion_IAU.svg. One change: there the arm stops between ξ and
  // ν, and chains only join stars, so here it ends at ξ.
  {
    hub: '/mitologia-griega/',
    title: 'Orión, el cazador',
    text: 'Orión, el gigante cazador, presumió de poder matar a cualquier criatura de la Tierra, y Gea envió un escorpión que acabó con él. En el cielo, Orión se oculta cada vez que sale el Escorpión.',
    link: { href: '/artemisa/#orion', label: 'Leer el mito de Orión' },
    chains: [
      // The shoulders, and the head at Meissa.
      [2061, 1790, 1879, 2061],
      // Betelgeuse down to Saiph; the belt up to Bellatrix; Mintaka, η, Rigel.
      [2061, 1948, 2004],
      [1948, 1903, 1852, 1790],
      [1852, 1788, 1713],
      // The raised club: the arm through μ, then ξ, χ2, χ1 and ν.
      [2061, 2124, 2199, 2135, 2047, 2159],
      // The shield, a lion's skin in some tellings: 11 Orionis, ο2, then π1 to π6.
      [1790, 1543],
      [1638, 1580, 1570, 1544, 1543, 1552, 1567, 1601],
    ],
    labels: [
      [2061, 'Betelgeuse', 'left'],
      [1713, 'Rigel', 'right'],
    ],
  },
  // Jacob Grimm, Teutonic Mythology (trans. Stallybrass), ch. 22, p. 726: the
  // belt is "Friggjarrockr, Friggerok" in Scandinavia, later Mary's distaff
  // (Mariarok). Sweden in particular: Ebbe Schön, Asa-Tors hammare (2004), as
  // cited by Wikipedia's "Frigg", which also gives Frejerock, Freyja's distaff.
  {
    hub: '/mitologia-nordica/',
    title: 'La rueca de Frigg',
    text: 'En Suecia, las tres estrellas del cinturón de Orión eran Friggerock, la rueca de Frigg, la esposa de Odín, diosa del hogar a la que se imaginaba hilando.',
    link: { href: '/frigg/', label: 'Leer sobre Frigg' },
    chains: [[1948, 1903, 1852]],
    labels: [
      [1948, 'Alnitak', 'below'],
      [1903, 'Alnilam', 'left'],
      [1852, 'Mintaka', 'above'],
    ],
  },
  // Pyramid Texts, Utterance 442 (§819-820): "Osiris has come as Orion" (Sah);
  // Utterance 366 (§632): Isis "ready as Sothis" (Sopdet). Sirius is lost in
  // the sun's glare for about seventy days, and its first dawn rising heralded
  // the Nile flood and the new year.
  // The figure is ours: these texts make Sah Orion but don't say which stars
  // form his body. The head at Meissa and the arms at μ and π3 are our drawing,
  // like the Japanese drum below.
  {
    hub: '/mitologia-egipcia/',
    title: 'Sah y Sopdet',
    text: 'Para los egipcios, Orión era Sah, identificado con Osiris, y Sirio era Sopdet, la estrella de Isis. Cuando Sopdet volvía a verse al alba, tras meses oculta, anunciaba la crecida del Nilo.',
    link: { href: '/mito-osiris-isis/', label: 'Leer el mito de Osiris e Isis' },
    chains: [
      [1879, 2061],
      [1879, 1790],
      [2061, 1948, 1903, 1852, 1790],
      [1948, 2004],
      [1852, 1713],
      // Arms: one back, one forward.
      [2061, 2124],
      [1790, 1543],
    ],
    marks: [2491],
    labels: [
      [1879, 'Sah', 'above'],
      [2491, 'Sopdet (Sirio)', 'below'],
    ],
  },
  // Japanese star names are local. 鼓星 was recorded in Ayabe (Kyoto) and in
  // Kōfu and Enzan (Yamanashi), "the shape likened to a tsuzumi": Kitao Kōichi,
  // Nihon no hoshina jiten (Hara Shobō, 2018), pp. 99-150. Sources don't say
  // which stars make the drum; the hourglass of the four bright stars waisted
  // at the belt is ours (Kitao records クビレボシ, "the waisted star", in Shizuoka,
  // with exactly those stars).
  // Betelgeuse 平家星 and Rigel 源氏星, after the Taira's red banner and the
  // Minamoto's white, is the standard assignment (Nojiri Hōei, Nihon seimei
  // jiten, 1973, pp. 154-155; the Daijisen; Britannica Japan). The names come
  // from Ibi District, Gifu, reported to Nojiri c. 1950 by 香田寿男 (Kōda), and
  // there they were the other way round: Kitao, "Genji-boshi to Heike-boshi",
  // Tenkai, Nov. 2005, p. 648, and Tenmon minzokugaku josetsu (2006), p. 39.
  {
    hub: '/mitologia-japonesa/',
    title: 'Tsuzumi-boshi, la estrella tambor',
    text: 'En partes de Japón, Orión era un tsuzumi, un tambor de cintura estrecha. Hoy Betelgeuse y Rigel son Heike-boshi y Genji-boshi, por las banderas roja y blanca de la guerra Genpei, aunque en Gifu, donde se recogieron los nombres, eran al revés.',
    link: { href: '/mitologia-japonesa/', label: 'Explorar la mitología japonesa' },
    // The drum: the four bright stars, waisted at the belt.
    chains: [
      [2061, 1790],
      [2061, 1948, 1903, 1852, 1790],
      [1948, 2004, 1713, 1852],
    ],
    labels: [
      [2061, 'Heike-boshi', 'left'],
      [1713, 'Genji-boshi', 'right'],
    ],
  },
];

/** Names shown on hover, the forms used in Spanish (IAU names otherwise). */
export const STAR_NAMES: Record<number, string> = {
  2061: 'Betelgeuse',
  1713: 'Rigel',
  1790: 'Bellatrix',
  2004: 'Saiph',
  1948: 'Alnitak',
  1903: 'Alnilam',
  1852: 'Mintaka',
  1879: 'Meissa',
  1543: 'Tabit',
  1899: 'Hatysa',
  2491: 'Sirio',
  2943: 'Proción',
  1457: 'Aldebarán',
  1409: 'Ain',
  2891: 'Cástor',
  2990: 'Pólux',
  1708: 'Capella',
  2088: 'Menkalinan',
  1791: 'Elnath',
  2421: 'Alhena',
  2286: 'Tejat',
  2777: 'Wasat',
  2294: 'Mirzam',
  2618: 'Adhara',
  2693: 'Wezen',
  2827: 'Aludra',
  1702: 'Arneb',
  1865: 'Nihal',
  1666: 'Cursa',
  1231: 'Zaurak',
  1165: 'Alcíone',
  1178: 'Atlas',
  1142: 'Electra',
  1149: 'Maya',
  1156: 'Mérope',
  1145: 'Taygeta',
  1017: 'Mirfak',
  936: 'Algol',
  617: 'Hamal',
  911: 'Menkar',
};

/* Projection --------------------------------------------------------------- */

/** The centre of the projection (Orion) and its scale, in sky units per unit of stereographic radius. */
const CENTRE = { ra: 84, dec: 5 };
const SCALE = 1137;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Stereographic projection, east on the left. Null for stars too far round the sphere. */
function project(ra: number, dec: number): [number, number] | null {
  const a = rad(ra);
  const d = rad(dec);
  const a0 = rad(CENTRE.ra);
  const d0 = rad(CENTRE.dec);
  const cosC = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0);
  if (cosC < -0.2) return null;
  const k = 2 / (1 + cosC);
  const x = k * Math.cos(d) * Math.sin(a - a0);
  const y = k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0));
  return [-x * SCALE, -y * SCALE];
}

/* Stars --------------------------------------------------------------------- */

/** Colour from the B-V index: blue-white, white, yellowish, orange (Betelgeuse). */
export type Tone = '' | 'cool' | 'warm' | 'red';
const toneOf = (bv: number | null): Tone =>
  bv === null ? '' : bv < -0.05 ? 'cool' : bv < 0.6 ? '' : bv < 1.25 ? 'warm' : 'red';

/**
 * Stars are dots of a fixed size on screen (zero-length strokes with round caps
 * and `vector-effect: non-scaling-stroke`), so they stay points at any zoom and
 * the camera only changes the spacing, as in a planetarium. Diameter in CSS px:
 * Sirius 8.4, Rigel 6.6, the belt about 4.5, magnitude 3 about 3.3.
 */
const diameterOf = (mag: number) => +Math.max(1.8, 8.4 - 1.15 * (mag + 1.46)).toFixed(1);

/** Stars brighter than this are drawn one by one; the rest in batches. */
const BRIGHT = 3.2;

/** The smallest dot for a star that a figure uses. */
const FIGURE_STAR = 3.2;

/** Faint stars by magnitude: dot size (px) and opacity. */
const FAINT_CLASSES = [
  { max: 4.2, width: 2.6, opacity: 1 },
  { max: 5.0, width: 2.2, opacity: 0.85 },
  { max: 5.5, width: 1.9, opacity: 0.7 },
  { max: 6.1, width: 1.6, opacity: 0.55 },
];

/** Width in sky units of each ring of faint stars around the phoenix's heart (the opening ripples through them). */
const RING = 160;

/** Room around a figure in the frame, in viewBox units. */
const PAD = 30;
/**
 * Star names on the chart, in viewBox units, whatever the zoom: about 15px on
 * the desktop hero (band), and 14px on a phone, where the box is drawn smaller.
 */
const LABEL = { band: 15, box: 19 };
/** How far the camera zooms out (to take in Sirius) and in (to the three stars of the belt). */
const ZOOM = { min: 0.55, max: 2.6 };

export interface SkyStar {
  hr: number;
  x: number;
  y: number;
  /** Dot diameter in CSS px. */
  size: number;
  tone: Tone;
  name?: string;
}

/* The phoenix over Orion ----------------------------------------------------- */

/**
 * Where the logo's phoenix sits over the stars: the similarity (scale,
 * rotation, shift) that best lays its landmarks on these stars, by least
 * squares. Returns the SVG matrix and a function mapping logo points.
 */
const PHOENIX_ANCHORS: [keyof typeof PHOENIX_LANDMARKS, number][] = [
  ['head', 1879], // Meissa
  ['tail', 1899], // ι Orionis, the tip of the sword
  ['rightWingTip', 1676], // 15 Orionis
  ['rightWing', 1570], // π1 Orionis
  ['leftWing', 2241], // 74 Orionis
  ['leftWingTip', 2047], // χ1 Orionis
];

function phoenixFit(position: (hr: number) => [number, number]) {
  const pairs = PHOENIX_ANCHORS.map(([mark, hr]) => [PHOENIX_LANDMARKS[mark], position(hr)] as const);
  const mean = (pick: (p: (typeof pairs)[number]) => number) => pairs.reduce((s, p) => s + pick(p), 0) / pairs.length;
  const [lx, ly, px, py] = [mean((p) => p[0][0]), mean((p) => p[0][1]), mean((p) => p[1][0]), mean((p) => p[1][1])];
  let dot = 0;
  let cross = 0;
  let norm = 0;
  for (const [[x, y], [X, Y]] of pairs) {
    const [u, v, U, V] = [x - lx, y - ly, X - px, Y - py];
    dot += u * U + v * V;
    cross += u * V - v * U;
    norm += u * u + v * v;
  }
  const a = dot / norm;
  const b = cross / norm;
  const tx = px - (a * lx - b * ly);
  const ty = py - (b * lx + a * ly);
  return {
    transform: `matrix(${[a, b, -b, a, tx, ty].map((n) => +n.toFixed(4)).join(' ')})`,
    map: ([x, y]: readonly [number, number]): [number, number] => [a * x - b * y + tx, b * x + a * y + ty],
  };
}

/* The scene ------------------------------------------------------------------ */

export interface SkyFigure {
  reading: Reading;
  /** Lines between stars, in drawing order; the stars' halos hide their ends. */
  segments: [number, number, number, number][];
  labels: { x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end' }[];
  marks: { x: number; y: number; r: number }[];
  /** HR numbers of the stars it uses. */
  stars: number[];
  /** The camera for this reading: translate(x y) scale(z) on the sky. */
  view: { x: number; y: number; z: number };
  /** Font size in sky units for its labels, so they read the same at any zoom. */
  fontSize: number;
}

export interface SkyScene {
  /** The default frame (the phoenix): x, y, width, height, in sky units. */
  viewBox: [number, number, number, number];
  /** Bright, named and figure stars, one element each. */
  stars: SkyStar[];
  /** Faint stars in rings around the heart, each ring a few dot paths by size. */
  rings: { width: number; opacity: number; d: string }[][];
  figures: SkyFigure[];
  atlas: { transform: string; paths: readonly string[] };
  /** The phoenix's heart (ω Orionis), where animations spread from. */
  heart: [number, number];
}

/**
 * The stars and figures, ready to draw. `field` is where the sky is shown:
 * 'band' for the desktop hero, a band much wider than the frame that only
 * shows the phoenix; 'box' for the lesson, whose field reaches a little past
 * the frame. It sets how much sky around the frame to include and the size of
 * the star names.
 */
export function buildSky(catalog: CatalogStar[], readings: Reading[], field: 'band' | 'box'): SkyScene {
  const pos = new Map<number, [number, number]>();
  for (const [hr, ra, dec] of catalog) {
    const p = project(ra, dec);
    if (p) pos.set(hr, p);
  }
  const at = (hr: number) => {
    const p = pos.get(hr);
    if (!p) throw new Error(`Sky: star HR ${hr} is not in the catalogue, or too far from Orion to draw`);
    return p;
  };
  const byHr = new Map(catalog.map((s) => [s[0], s]));
  const size = (hr: number) => Math.max(FIGURE_STAR, diameterOf(byHr.get(hr)![3]));

  const fit = phoenixFit(at);
  const atlasPoints = PHOENIX_PATHS.flatMap((d) =>
    [...d.matchAll(/(-?\d+(?:\.\d+)?)\s(-?\d+(?:\.\d+)?)/g)].map((m) => fit.map([Number(m[1]), Number(m[2])])),
  );

  // The default frame: the phoenix and its stars, with room around them.
  const phoenix = readings.find((r) => r.atlas);
  const [x0, y0, x1, y1] = bounds([...atlasPoints, ...(phoenix?.chains.flat().map(at) ?? [])]);
  const viewBox = [x0 - PAD, y0 - PAD, x1 - x0 + 2 * PAD, y1 - y0 + 2 * PAD].map(round1) as SkyScene['viewBox'];
  const [vx, vy, vw, vh] = viewBox;
  const heart = at(1934);

  /*
   * The sky to include around the frame. The band only ever shows the
   * phoenix: it runs to the right edge of screens up to 2560px, and a little
   * above and below the frame, enough for the lift and turn as the hero
   * scrolls away; on its left, navy covers the text column. The box takes in
   * what the widest view (Sah and Sirius) shows across a tablet's width.
   */
  const margin = field === 'band' ? { left: 400, right: 850, y: 200 } : { left: 360, right: 360, y: 400 };
  const inField = ([x, y]: [number, number]) =>
    x > vx - margin.left && x < vx + vw + margin.right && y > vy - margin.y && y < vy + vh + margin.y;

  const used = new Set(readings.flatMap((r) => [...r.chains.flat(), ...(r.marks ?? [])]));
  const stars: SkyStar[] = [];
  const rings: string[][][] = [];
  for (const [hr, , , mag, bv] of catalog) {
    const p = pos.get(hr);
    if (!p || !inField(p)) continue;
    if (mag <= BRIGHT || used.has(hr) || STAR_NAMES[hr]) {
      // Figure stars are drawn a little larger than their brightness, as on star charts.
      const size = used.has(hr) ? Math.max(FIGURE_STAR, diameterOf(mag)) : diameterOf(mag);
      stars.push({ hr, x: round1(p[0]), y: round1(p[1]), size, tone: toneOf(bv), name: STAR_NAMES[hr] });
      continue;
    }
    const ring = Math.floor(Math.hypot(p[0] - heart[0], p[1] - heart[1]) / RING);
    const cls = FAINT_CLASSES.findIndex((c) => mag <= c.max);
    ((rings[ring] ??= FAINT_CLASSES.map(() => []))[cls]).push(`M${Math.round(p[0])} ${Math.round(p[1])}h0`);
  }
  // Brightest last, so they paint on top.
  stars.sort((a, b) => a.size - b.size);

  const figures = readings.map((reading): SkyFigure => {
    const segments: SkyFigure['segments'] = [];
    for (const chain of reading.chains) {
      for (let i = 1; i < chain.length; i++) {
        segments.push([...at(chain[i - 1]), ...at(chain[i])].map(round1) as SkyFigure['segments'][number]);
      }
    }
    const figureStars = [...new Set([...reading.chains.flat(), ...(reading.marks ?? [])])];
    const points = figureStars.map(at);
    if (reading.atlas) points.push(...atlasPoints);

    // Labels and rings are in sky units, so they shrink as the camera zooms in, to stay one size on screen.
    const placeLabels = (z: number) =>
      (reading.labels ?? []).map(([hr, text, side]) => {
        const [x, y] = at(hr);
        const fontSize = LABEL[field] / z;
        const gap = (size(hr) / 2 + 7) / z;
        const width = text.length * 0.55 * fontSize;
        const place = {
          left: { x: x - gap, y: y + fontSize * 0.35, anchor: 'end' as const },
          right: { x: x + gap, y: y + fontSize * 0.35, anchor: 'start' as const },
          above: { x, y: y - gap - fontSize * 0.2, anchor: 'middle' as const },
          below: { x, y: y + gap + fontSize * 0.85, anchor: 'middle' as const },
        }[side];
        const left = place.anchor === 'end' ? place.x - width : place.anchor === 'middle' ? place.x - width / 2 : place.x;
        const box: [number, number][] = [
          [left, place.y - fontSize * 0.8],
          [left + width, place.y + fontSize * 0.2],
        ];
        return { ...place, text, box };
      });

    // The camera fits the figure and its labels in the frame. Label sizes depend on the zoom, so a few passes settle it.
    let z = 1;
    let box = bounds(points);
    for (let pass = 0; pass < (reading.atlas ? 0 : 4); pass++) {
      box = bounds([...points, ...placeLabels(z).flatMap((l) => l.box)]);
      z = clamp(Math.min((vw - 2 * PAD) / (box[2] - box[0]), (vh - 2 * PAD) / (box[3] - box[1])), ZOOM.min, ZOOM.max);
    }
    if (!reading.atlas) box = bounds([...points, ...placeLabels(z).flatMap((l) => l.box)]);
    const [cx, cy] = reading.atlas ? [vx + vw / 2, vy + vh / 2] : [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    const view = { x: round1(vx + vw / 2 - z * cx), y: round1(vy + vh / 2 - z * cy), z: +z.toFixed(3) };
    const fontSize = round1(LABEL[field] / z);
    const labels = placeLabels(z).map((l) => ({ x: round1(l.x), y: round1(l.y), text: l.text, anchor: l.anchor }));
    const marks = (reading.marks ?? []).map((hr) => {
      const [x, y] = at(hr);
      return { x: round1(x), y: round1(y), r: round1((size(hr) / 2 + 8) / z) };
    });
    return { reading, segments, labels, marks, stars: figureStars, view, fontSize };
  });

  return {
    viewBox,
    stars,
    rings: Array.from(rings, (ring) =>
      (ring ?? []).flatMap((ds, i) => (ds.length ? [{ width: FAINT_CLASSES[i].width, opacity: FAINT_CLASSES[i].opacity, d: ds.join('') }] : [])),
    ),
    figures,
    atlas: { transform: fit.transform, paths: PHOENIX_PATHS },
    heart: heart.map(round1) as [number, number],
  };
}

function bounds(points: [number, number][]): [number, number, number, number] {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const round1 = (n: number) => Math.round(n * 10) / 10;

/* Markup --------------------------------------------------------------------- */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const dot = (x: number, y: number) => `M${x} ${y}h0`;

/**
 * The SVG content of a scene (everything inside <svg>), as a string. Sky.astro
 * sets it with set:html, so Astro adds no scoping attributes to every star, and
 * styles it with :global() under its root class.
 *
 * The structure, which scripts/sky.ts relies on:
 *   g.sky-camera                   transform: the active reading's camera
 *     g.sky-far                      the faint stars (a depth layer)
 *       g.sky-ring[data-ring] > path   ring by ring from the heart
 *     g.sky-near                     everything else (the other depth layer)
 *       g.sky-atlas > path             the logo's phoenix (the site's reading)
 *       g.sky-fig[data-reading]        per reading: line, circle.sky-mark, text;
 *                                      data-view is its camera, data-stars its stars
 *       g.sky-halos > path[data-hr]    navy dots that stop lines short of stars
 *       g.sky-stars > path[data-hr]    bright, named and figure stars
 *   g.sky-tip > text                 the star name shown on hover
 */
export function skyMarkup(scene: SkyScene, active: number, accents: string[]): string {
  const { view } = scene.figures[active];
  const rings = scene.rings
    .map(
      (ring, i) =>
        `<g class="sky-ring" data-ring="${i}">${ring.map((p) => `<path d="${p.d}" stroke-width="${p.width}" opacity="${p.opacity}"/>`).join('')}</g>`,
    )
    .join('');
  const atlas = `<g class="sky-atlas" transform="${scene.atlas.transform}">${scene.atlas.paths.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  const figures = scene.figures
    .map((fig, i) => {
      const lines = fig.segments.map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`).join('');
      const marks = fig.marks.map((m) => `<circle class="sky-mark" cx="${m.x}" cy="${m.y}" r="${m.r}"/>`).join('');
      const labels = fig.labels.map((l) => `<text x="${l.x}" y="${l.y}" text-anchor="${l.anchor}">${esc(l.text)}</text>`).join('');
      const { x, y, z } = fig.view;
      return `<g class="sky-fig" data-reading="${i}" data-view="${x} ${y} ${z}" data-stars="${fig.stars.join(' ')}" font-size="${fig.fontSize}" style="--fig-accent:${accents[i]}"${i === active ? ' data-active=""' : ''}>${lines}${marks}${labels}</g>`;
    })
    .join('');
  const inFigures = new Set(scene.figures.flatMap((f) => f.stars));
  const halos = scene.stars
    .filter((s) => inFigures.has(s.hr))
    .map((s) => `<path d="${dot(s.x, s.y)}" stroke-width="${+(s.size + 9).toFixed(1)}" data-hr="${s.hr}"/>`)
    .join('');
  const stars = scene.stars
    .map((s) => {
      const attrs = [`d="${dot(s.x, s.y)}"`, `stroke-width="${s.size}"`];
      if (s.tone) attrs.push(`class="${s.tone}"`);
      attrs.push(`data-hr="${s.hr}"`);
      if (s.name) attrs.push(`data-name="${esc(s.name)}"`);
      return `<path ${attrs.join(' ')}/>`;
    })
    .join('');
  return (
    `<g class="sky-camera" transform="translate(${view.x} ${view.y}) scale(${view.z})">` +
    `<g class="sky-far">${rings}</g>` +
    `<g class="sky-near">${atlas}${figures}<g class="sky-halos">${halos}</g><g class="sky-stars">${stars}</g></g></g>` +
    `<g class="sky-tip"><text></text></g>`
  );
}
