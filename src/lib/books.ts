/**
 * "Para seguir leyendo" (FurtherReading.astro): books at the end of every
 * myth, with affiliate links to Casa del Libro. Its programme runs on Awin
 * (merchant 21491, 5% commission, 30-day cookie); links go through Awin's
 * deep-link redirect once `AWIN.publisher` is set, and straight to the shop
 * until then.
 *
 * A myth lists its own books first (`BY_MYTH`: the ancient source that tells
 * it, or a book about it), then its mythology's (`BY_MYTHOLOGY`), up to
 * `MAX_BOOKS`. A mythology with no list here gets no block, so a new one
 * needs its books added before its myths show any.
 *
 * Every edition was checked as in stock and sold by Casa del Libro itself in
 * December 2026: Awin cancels sales of second-hand and marketplace copies, so
 * out-of-print editions earn nothing. When an edition goes out of print, swap
 * in the current one (a new URL: the ISBN and the shop's id both change).
 * Product URLs are /libro-<slug>/<ISBN>/<id>; the id is required.
 *
 * The choice of books and the notes are drafts for the owner to review.
 */
import type { Mythology } from '@/lib/menu';

export interface Book {
  title: string;
  author: string;
  /** Publisher and year of the linked edition. */
  edition: string;
  /** Why read it, in a sentence. */
  note: string;
  /** The edition's page on casadellibro.com. */
  url: string;
}

/** The shop, named in the affiliate disclosure. */
export const STORE = 'Casa del Libro';

export const AWIN = {
  /** Casa del Libro's programme on Awin. */
  merchant: 21491,
  /**
   * The site's Awin publisher ID (a number, shown in the Awin dashboard once
   * Casa del Libro accepts the site). Empty: links go straight to the shop and
   * earn nothing.
   */
  publisher: '',
};

/** Books shown per myth, at most. */
export const MAX_BOOKS = 3;

const BOOKS = {
  // Griega
  graves: {
    title: 'Los mitos griegos, 1',
    author: 'Robert Graves',
    edition: 'Alianza Editorial, 2024',
    note: 'Los mitos uno a uno, con todas sus versiones y las fuentes antiguas de cada una. Es el primero de dos tomos.',
    url: 'https://www.casadellibro.com/libro-los-mitos-griegos-1/9788411486699/15910017',
  },
  grimal: {
    title: 'Diccionario de mitología griega y romana',
    author: 'Pierre Grimal',
    edition: 'Paidós, 2010',
    note: 'El diccionario de referencia: dioses, héroes y lugares, con las fuentes de cada leyenda.',
    url: 'https://www.casadellibro.com/libro-diccionario-de-mitologia-griega-y-romana/9788449324574/1808651',
  },
  garciaGual: {
    title: 'Introducción a la mitología griega',
    author: 'Carlos García Gual',
    edition: 'Alianza Editorial, 2013',
    note: 'Qué es un mito griego, cómo ha llegado hasta nosotros y cómo se ha interpretado, por uno de los grandes helenistas españoles.',
    url: 'https://www.casadellibro.com/libro-introduccion-a-la-mitologia-griega/9788420675442/2103872',
  },
  hesiodo: {
    title: 'Teogonía. Trabajos y días. Escudo. Certamen',
    author: 'Hesíodo',
    edition: 'Alianza Editorial, 2013',
    note: 'La Teogonía, compuesta hacia el año 700 a. C., cuenta el origen del mundo y de los dioses, la guerra contra los titanes y el castigo de Prometeo.',
    url: 'https://www.casadellibro.com/libro-teogonia-trabajos-y-dias-escudo-certamen/9788420678825/2236316',
  },
  apolonio: {
    title: 'Las Argonáuticas',
    author: 'Apolonio de Rodas',
    edition: 'Cátedra, 2003',
    note: 'El viaje de los argonautas en busca del vellocino de oro, en el poema épico del siglo III a. C. que lo cuenta entero.',
    url: 'https://www.casadellibro.com/libro-las-argonauticas/9788437605814/450682',
  },
  ovidio: {
    title: 'Metamorfosis',
    author: 'Ovidio',
    edition: 'Alianza Editorial, 2015',
    note: 'Unos doscientos cincuenta mitos de transformaciones, en verso, entre ellos los de Dafne, Narciso, Orfeo, Midas y Perseo.',
    url: 'https://www.casadellibro.com/libro-metamorfosis/9788420697208/2502579',
  },
  apolodoro: {
    title: 'Biblioteca mitológica',
    author: 'Apolodoro',
    edition: 'Alianza Editorial, 2016',
    note: 'Un manual antiguo que resume la mitología griega, del origen de los dioses a la guerra de Troya, con los héroes y sus linajes.',
    url: 'https://www.casadellibro.com/libro-biblioteca-mitologica/9788491044277/3041190',
  },
  camus: {
    title: 'El mito de Sísifo',
    author: 'Albert Camus',
    edition: 'Penguin Bolsillo, 2026',
    note: 'El ensayo en el que Camus hace de Sísifo, condenado a empujar su roca para siempre, la imagen de la condición humana.',
    url: 'https://www.casadellibro.com/libro-el-mito-de-sisifo/9788466390521/17720484',
  },

  // Nórdica
  eddaMenor: {
    title: 'Edda menor',
    author: 'Snorri Sturluson',
    edition: 'Alianza Editorial, 2016',
    note: 'El manual que Snorri escribió hacia 1220 para los poetas: la fuente principal de los mitos nórdicos, de la creación al Ragnarok.',
    url: 'https://www.casadellibro.com/libro-edda-menor/9788491043423/2990783',
  },
  eddaMayor: {
    title: 'Edda mayor',
    author: 'Edición de Luis Lerate',
    edition: 'Alianza Editorial, 2016',
    note: 'Los poemas anónimos sobre los dioses y héroes nórdicos, entre ellos la Völuspá, que cuenta el origen y el fin del mundo.',
    url: 'https://www.casadellibro.com/libro-edda-mayor/9788491043430/2990787',
  },
  gaiman: {
    title: 'Mitos nórdicos',
    author: 'Neil Gaiman',
    edition: 'Destino, 2017',
    note: 'Los mitos nórdicos contados de nuevo como relatos, de la creación al Ragnarok: la lectura más amena para empezar.',
    url: 'https://www.casadellibro.com/libro-mitos-nordicos/9788423352838/5807427',
  },

  // Egipcia
  armour: {
    title: 'Dioses y mitos del antiguo Egipto',
    author: 'Robert A. Armour',
    edition: 'Alianza Editorial, 2014',
    note: 'Una introducción clara a los dioses egipcios y sus mitos, a partir de los textos faraónicos y de los autores griegos y romanos.',
    url: 'https://www.casadellibro.com/libro-dioses-y-mitos-del-antiguo-egipto/9788420683287/2250002',
  },
  muertos: {
    title: 'Libro de los muertos',
    author: 'Edición de Federico Lara Peinado',
    edition: 'Tecnos, 2009',
    note: 'Los conjuros que acompañaban al difunto en su viaje al más allá, traducidos y anotados.',
    url: 'https://www.casadellibro.com/libro-libro-de-los-muertos-5-ed/9788430948048/1243288',
  },

  // Japonesa
  kojiki: {
    title: 'Kojiki. Crónicas de antiguos hechos de Japón',
    author: 'Ō no Yasumaro',
    edition: 'Trotta, 2018',
    note: 'La obra más antigua de Japón (712): el origen del mundo, Izanagi e Izanami, Amaterasu y los primeros emperadores.',
    url: 'https://www.casadellibro.com/libro-kojiki-cronicas-de-antiguos-hechos-de-japon/9788498797671/6561588',
  },
  carretero: {
    title: 'Breve historia de la mitología japonesa',
    author: 'Luis Antonio Carretero',
    edition: 'Nowtilus, 2021',
    note: 'Los mitos japoneses, del Kojiki y el Nihonshoki a su huella en el manga, el anime y los videojuegos.',
    url: 'https://www.casadellibro.com/libro-breve-historia-de-la-mitologia-japonesa-mitos-cuentos-y-leyenda-s/9788413051017/11394894',
  },
  blair: {
    title: 'Mitos y leyendas de Japón',
    author: 'Gavin Blair',
    edition: 'Llibreria Universitària, 2024',
    note: 'Quince relatos de la tradición japonesa: mitos de la creación, leyendas sintoístas de kami, cuentos budistas y yōkai.',
    url: 'https://www.casadellibro.com/libro-mitos-y-leyendas-de-japon/9788419282996/16429344',
  },
} satisfies Record<string, Book>;

type BookId = keyof typeof BOOKS;

/** By hub page: the books for every myth of that mythology. */
const BY_MYTHOLOGY: Record<string, BookId[]> = {
  '/mitologia-griega/': ['graves', 'grimal', 'garciaGual'],
  '/mitologia-nordica/': ['eddaMenor', 'eddaMayor', 'gaiman'],
  '/mitologia-egipcia/': ['armour', 'muertos'],
  '/mitologia-japonesa/': ['kojiki', 'carretero', 'blair'],
};

/** By myth: the books that tell that myth in particular, listed first. */
const BY_MYTH: Record<string, BookId[]> = {
  '/cosmogonia-griega/': ['hesiodo'],
  '/titanomaquia/': ['hesiodo'],
  '/mito-prometeo/': ['hesiodo'],
  '/jason-argonautas/': ['apolonio'],
  '/apolo-dafne/': ['ovidio'],
  '/mito-narciso/': ['ovidio'],
  '/mito-orfeo-euridice/': ['ovidio'],
  '/mito-rey-midas/': ['ovidio'],
  '/mito-perseo-medusa/': ['apolodoro', 'ovidio'],
  '/mito-minotauro/': ['apolodoro'],
  '/mito-sisifo/': ['camus'],
  // The Völuspá tells it; Snorri retells it from that poem.
  '/ragnarok/': ['eddaMayor'],
};

/** The books for a myth: its own, then its mythology's, without repeats. */
export function furtherReading(uri: string, mythology: Mythology | undefined): Book[] {
  const ids = [...(BY_MYTH[uri] ?? []), ...((mythology && BY_MYTHOLOGY[mythology.href]) ?? [])];
  return [...new Set(ids)].slice(0, MAX_BOOKS).map((id) => BOOKS[id]);
}

/**
 * Myths in `BY_MYTH` that are no longer published (renamed or deleted), so
 * their books would never show. Reported by the build, not fatal: nothing
 * links to them.
 */
export function unpublishedBookMyths(myths: Set<string>): string[] {
  return Object.keys(BY_MYTH).filter((uri) => !myths.has(uri));
}

/**
 * The link for a book. With a publisher ID it goes through Awin's deep-link
 * redirect, which sets the 30-day cookie and lands on the book's page;
 * `clickref` (the myth's slug) shows in Awin's reports which myths sell.
 * `ued`, the destination, goes last, as Awin recommends.
 */
export function affiliateUrl(book: Book, clickref: string): string {
  if (!AWIN.publisher) return book.url;
  const params = new URLSearchParams({
    awinmid: String(AWIN.merchant),
    awinaffid: AWIN.publisher,
    clickref,
    ued: book.url,
  });
  return `https://www.awin1.com/cread.php?${params}`;
}
