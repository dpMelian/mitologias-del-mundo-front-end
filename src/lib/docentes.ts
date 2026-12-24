/**
 * The page for teachers, /para-docentes/ (pages/para-docentes.astro): how to
 * use the site in class, and reading lists to assign. The lists are chosen by
 * hand, by theme rather than by age or course, and several mix mythologies so
 * a class can compare how each people told the same thing.
 *
 * Each list names its articles by URI. `resolveLists()` fails the build if one
 * is no longer published (a renamed or deleted page), so a list never links to
 * a missing page. Reading times and mythology names are worked out at build
 * time, so they follow the articles as they change.
 */
import { mythologyOf, type Mythology } from '@/lib/menu';
import { readingMinutes } from '@/lib/reading';
import type { WPCategory, WPEntry } from '@/types/wp';

export const TEACHERS = { label: 'Para docentes', href: '/para-docentes/' };

export interface ReadingList {
  /** The list's anchor on the page. */
  id: string;
  title: string;
  /** What the list covers, in a sentence. */
  text: string;
  /** A suggestion for using it in class. */
  activity: string;
  /** Articles in reading order, by URI. */
  uris: string[];
}

export const READING_LISTS: ReadingList[] = [
  {
    id: 'mitos-de-la-creacion',
    title: 'Mitos de la creación',
    text: 'Cuatro pueblos, cuatro respuestas a cómo empezó todo: el Caos griego, las aguas de Nun, el vacío nórdico y la lanza de Izanagi e Izanami.',
    activity: 'Repartid los cuatro mitos entre grupos y comparad qué había antes del mundo en cada uno y quién le dio forma.',
    uris: ['/cosmogonia-griega/', '/mito-egipcio-creacion/', '/mito-nordico-creacion/', '/mito-japones-creacion/'],
  },
  {
    id: 'dioses-del-olimpo',
    title: 'Los dioses del Olimpo',
    text: 'Los doce dioses que gobernaban desde el monte Olimpo, con una presentación de todos para empezar.',
    activity: 'Asigna un dios a cada alumno para que cuente quién es, cómo se le representa y un mito en el que aparezca.',
    uris: [
      '/dioses-olimpo/',
      '/zeus/',
      '/hera/',
      '/poseidon/',
      '/demeter/',
      '/atenea/',
      '/apolo/',
      '/artemisa/',
      '/ares/',
      '/afrodita/',
      '/hefesto/',
      '/hermes/',
      '/hestia/',
    ],
  },
  {
    id: 'la-muerte-y-el-mas-alla',
    title: 'La muerte y el más allá',
    text: 'Cómo imaginaron griegos, egipcios y nórdicos el mundo de los muertos, y quién lo gobernaba.',
    activity: 'Comparad quién decide el destino de los muertos en cada mitología y qué se premia o se castiga.',
    uris: ['/hades-inframundo/', '/persefone/', '/mito-orfeo-euridice/', '/anubis/', '/ammit/', '/hel/'],
  },
  {
    id: 'heroes-griegos',
    title: 'Héroes griegos',
    text: 'Cuatro héroes y sus pruebas: los doce trabajos, la Gorgona, el vellocino de oro y el laberinto.',
    activity: 'Que cada grupo siga el viaje de su héroe: la misión, las pruebas, la ayuda que recibe y el regreso.',
    uris: ['/heracles/', '/mito-perseo-medusa/', '/jason-argonautas/', '/mito-minotauro/'],
  },
  {
    id: 'mitos-con-moraleja',
    title: 'Mitos con moraleja',
    text: 'Historias breves sobre la codicia, el orgullo y el engaño, y lo que costaron.',
    activity: 'Leedlas en voz alta y debatid qué enseñaba cada mito a quienes lo escuchaban y si sigue valiendo hoy.',
    uris: ['/mito-rey-midas/', '/mito-narciso/', '/mito-sisifo/', '/mito-prometeo/'],
  },
  {
    id: 'criaturas-y-monstruos',
    title: 'Criaturas y monstruos',
    text: 'Guardianes, gigantes, lobos y serpientes de tres mitologías.',
    activity: 'Que cada alumno dibuje una criatura a partir de su descripción y después la compare con cómo la pintaron los artistas.',
    uris: ['/cerbero/', '/ciclopes/', '/centauros/', '/arpias/', '/fenrir/', '/jormundgander/', '/apofis/'],
  },
];

export interface ResolvedList extends Omit<ReadingList, 'uris'> {
  items: { href: string; title: string; minutes: number; mythology?: string }[];
  minutes: number;
  /** True when the list spans more than one mythology: each item then names its own. */
  mixed: boolean;
}

/** The lists with their articles' titles, reading times and mythologies. Throws on an unpublished URI. */
export function resolveLists(entries: WPEntry[], myths: Mythology[], categories: WPCategory[]): ResolvedList[] {
  const byUri = new Map(entries.map((entry) => [entry.uri, entry]));
  return READING_LISTS.map(({ uris, ...list }) => {
    const items = uris.map((uri) => {
      const entry = byUri.get(uri);
      if (!entry) throw new Error(`Para docentes: "${list.title}" lists ${uri}, which is not published`);
      return {
        href: uri,
        title: entry.title,
        minutes: readingMinutes(entry),
        mythology: mythologyOf(uri, myths, categories)?.label,
      };
    });
    return {
      ...list,
      items,
      minutes: items.reduce((sum, item) => sum + item.minutes, 0),
      mixed: new Set(items.map((item) => item.mythology)).size > 1,
    };
  });
}
