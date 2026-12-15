/**
 * Motion for the home sky (Sky.astro, lib/sky.ts), with Anime.js. Loaded on
 * demand and only when motion is allowed: the tabs work without it.
 *
 * - open(): the opening, once, in under five seconds (WCAG 2.2.2 would need a
 *   pause control for longer). The sky lights up ring by ring from the
 *   phoenix's heart, the phoenix etches itself in, its lines draw from head to
 *   wing tips with each star flaring as its line reaches it, and a wave of
 *   light runs out through every star.
 * - rest(): no opening (the reader saw it in the hero): the chart stays as
 *   it is, and only changes of reading animate.
 * - show(from, to): a change of reading. The old lines withdraw, the camera
 *   travels to the new framing (closer for a small figure, wider to take in
 *   Sirius), and the new figure draws in its mythology's colour.
 * - In the hero (the phoenix only): with a mouse, the faint stars shift
 *   against the bright ones as the pointer moves (depth), and a star's name
 *   appears when the pointer is near it. The sky turns slightly as the hero
 *   scrolls away.
 */
import { animate, createAnimatable, createTimeline, onScroll, stagger, utils } from 'animejs';
import type { Timeline } from 'animejs';
import { createDrawable } from 'animejs/svg';

export interface SkyMotion {
  /** Set the opening's start state (an empty sky) without playing it. */
  prime(): void;
  /** Play the opening. */
  open(): void;
  /** Skip the opening: the finished chart stays, and changes animate from here. */
  rest(): void;
  /** Redraw the sky from one reading to another. */
  show(from: number, to: number): void;
}

interface Star {
  el: SVGPathElement;
  x: number;
  y: number;
  /** Dot size at rest, in px. */
  size: number;
  /** Distance from the phoenix's heart, in sky units. */
  distance: number;
  name?: string;
}

export function skyMotion(svg: SVGSVGElement, options: { hero: boolean; active: () => number }): SkyMotion {
  const camera = svg.querySelector<SVGGElement>('.sky-camera')!;
  const rings = [...svg.querySelectorAll<SVGGElement>('.sky-ring')];
  const atlas = svg.querySelector<SVGGElement>('.sky-atlas');
  // Drawables start fully drawn (Anime.js's default is undrawn), so loading this changes nothing until a call does.
  const atlasPaths = atlas ? createDrawable(atlas.querySelectorAll('path'), 0, 1) : [];
  const [hx, hy] = (svg.dataset.heart ?? '0 0').split(' ').map(Number);

  const stars: Star[] = [...svg.querySelectorAll<SVGPathElement>('.sky-stars path')].map((el) => {
    const [x, y] = (el.getAttribute('d') ?? '').slice(1).split(/[ h]/).map(Number);
    return { el, x, y, size: Number(el.getAttribute('stroke-width')), distance: Math.hypot(x - hx, y - hy), name: el.dataset.name };
  });
  const starOf = new Map(stars.map((s) => [s.el, s]));
  const byHr = new Map(stars.map((s) => [Number(s.el.dataset.hr), s]));
  const size = (el: unknown) => starOf.get(el as SVGPathElement)?.size ?? 2;
  const distance = (el: unknown) => starOf.get(el as SVGPathElement)?.distance ?? 0;

  const figures = [...svg.querySelectorAll<SVGGElement>('.sky-fig')].map((g) => ({
    g,
    lines: createDrawable(g.querySelectorAll('line'), 0, 1),
    extras: [...g.querySelectorAll<SVGElement>('text, .sky-mark')],
    stars: (g.dataset.stars ?? '')
      .split(' ')
      .map((hr) => byHr.get(Number(hr))?.el)
      .filter((el): el is SVGPathElement => !!el),
    view: (g.dataset.view ?? '0 0 1').split(' ').map(Number) as [number, number, number],
  }));

  /*
   * The camera, as the sky point at the frame's centre and the log of the zoom:
   * tweening those (not the transform's numbers) travels in a straight line and
   * zooms at an even pace. `view` is the transform it gives, for the tip.
   */
  const box = svg.viewBox.baseVal;
  const [fx, fy] = [box.x + box.width / 2, box.y + box.height / 2];
  const lens = ([x, y, z]: [number, number, number]) => ({ cx: (fx - x) / z, cy: (fy - y) / z, lz: Math.log(z) });
  const cam = lens(figures[options.active()].view);
  const view = { x: 0, y: 0, z: 1 };
  const moveCamera = () => {
    view.z = Math.exp(cam.lz);
    view.x = fx - view.z * cam.cx;
    view.y = fy - view.z * cam.cy;
    camera.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.z})`);
  };
  moveCamera();

  // A star flares: it swells and settles back to its size (in px, as CSS needs a unit).
  const flare = (scale: number) => ({ from: (el: unknown) => `${size(el) * scale}px`, to: (el: unknown) => `${size(el)}px` });
  // Anime.js warns about animations without targets (a figure without labels), so empty lists are skipped.
  const hide = (targets: Element[]) => targets.length && utils.set(targets, { opacity: 0 });

  let running: Timeline | undefined;
  let opened = false;

  const prime = () => {
    svg.setAttribute('data-play', '');
    const figure = figures[options.active()];
    utils.set(rings, { opacity: 0 });
    hide(stars.map((s) => s.el));
    if (atlas) utils.set(atlasPaths, { draw: '0 0' });
    utils.set(figure.lines, { draw: '0 0' });
    hide(figure.extras);
  };

  const open = () => {
    if (!svg.hasAttribute('data-play')) prime();
    opened = true;
    const current = options.active();
    const figure = figures[current];
    const all = stars.map((s) => s.el);
    const step = 70;
    // The camera starts a little wide and settles, so the stars spread out as they light up.
    const rest = cam.lz;
    cam.lz = rest + Math.log(0.86);
    moveCamera();
    const tl = createTimeline({ defaults: { ease: 'out(3)' } })
      .add(cam, { lz: rest, duration: 3600, ease: 'out(4)', onUpdate: moveCamera }, 0)
      // The sky lights up from the heart outwards: faint stars ring by ring, bright ones by distance.
      .add(rings, { opacity: [0, 1], duration: 800, delay: stagger(75) }, 0)
      .add(all, { opacity: [0, 1], strokeWidth: flare(2.6), duration: 700, delay: (el: unknown) => Math.min(distance(el) * 0.8, 1200) }, 0)
      // The figure: its lines in order, each star flaring as its line arrives.
      .add(figure.lines, { draw: '0 1', duration: 420, delay: stagger(step), ease: 'inOut(2)' }, 1100)
      .add(figure.stars, { strokeWidth: flare(2.4), duration: 650, delay: stagger(step) }, 1100)
      // The beat: a wave of light from the heart through every star.
      .add(all, { strokeWidth: flare(1.8), duration: 650, delay: (el: unknown) => Math.min(distance(el) * 0.5, 1300) }, 2900);
    if (figure.extras.length) tl.add(figure.extras, { opacity: 1, duration: 400 }, 1100 + figure.lines.length * step);
    if (atlas && current === 0) {
      tl.add(atlasPaths, { draw: '0 1', duration: 1700, delay: stagger(40), ease: 'inOut(2)' }, 500).add(
        atlasPaths,
        { strokeOpacity: [{ to: 0.95, duration: 250 }, { to: 0.45, duration: 800 }], ease: 'inOut(2)' },
        2850,
      );
    }
    running = tl;
  };

  const rest = () => {
    opened = true;
  };

  const show = (from: number, to: number) => {
    // A new choice finishes whatever was playing (the opening, or the last change).
    running?.complete();
    const leaving = figures[from];
    const coming = figures[to];
    figures.forEach((f) => f.g.removeAttribute('data-leaving'));
    leaving.g.removeAttribute('data-active');
    coming.g.setAttribute('data-active', '');
    if (!opened) {
      // Chosen before the opening played (the phone sky, primed off screen): it opens on this figure.
      Object.assign(cam, lens(coming.view));
      moveCamera();
      if (atlas) atlas.style.opacity = to === 0 ? '' : '0';
      prime();
      return;
    }
    leaving.g.setAttribute('data-leaving', '');
    utils.set(coming.lines, { draw: '0 0' });
    hide(coming.extras);
    const step = 55;
    const enter = 600;
    const tl = createTimeline({
      defaults: { ease: 'out(3)' },
      onComplete: () => leaving.g.removeAttribute('data-leaving'),
    })
      .add(leaving.lines, { draw: '1 1', duration: 380, delay: stagger(14), ease: 'in(2)' }, 0)
      .add(cam, { ...lens(coming.view), duration: 1000, ease: 'inOut(3)', onUpdate: moveCamera }, 0)
      .add(coming.lines, { draw: '0 1', duration: 380, delay: stagger(step), ease: 'inOut(2)' }, enter)
      .add(coming.stars, { strokeWidth: flare(2.4), duration: 600, delay: stagger(45) }, enter);
    if (leaving.extras.length) tl.add(leaving.extras, { opacity: 0, duration: 200 }, 0);
    if (coming.extras.length) tl.add(coming.extras, { opacity: 1, duration: 350 }, enter + coming.lines.length * step + 150);
    if (atlas && from === 0) tl.add(atlas, { opacity: 0, duration: 300 }, 0);
    if (atlas && to === 0) {
      utils.set(atlasPaths, { draw: '0 0' });
      tl.add(atlas, { opacity: 1, duration: 1 }, enter).add(
        atlasPaths,
        { draw: '0 1', duration: 1300, delay: stagger(30), ease: 'inOut(2)' },
        enter,
      );
    }
    running = tl;
  };

  if (options.hero) {
    const hero = svg.closest('section');
    if (hero && matchMedia('(pointer: fine)').matches) {
      depth(hero, svg, view);
      nameOnHover(svg, stars.filter((s) => s.name));
    }
    // The sky turns a little as the hero scrolls away, driven by the scroll itself.
    if (hero) {
      // translateY, not y: on an <svg> element Anime.js would set its y attribute.
      animate(svg, {
        translateY: [0, -60],
        rotate: [0, -4],
        ease: 'linear',
        autoplay: onScroll({ target: hero, enter: 'top top', leave: 'top bottom', sync: true }),
      });
    }
  }

  return { prime, open, rest, show };
}

/**
 * With a mouse, the sky has depth: as the pointer crosses the hero, the faint
 * stars shift a little against the bright ones and the figures, as if the
 * reader leaned to look. It follows the pointer, and settles when it leaves.
 */
function depth(hero: HTMLElement, svg: SVGSVGElement, view: { z: number }) {
  const far = svg.querySelector('.sky-far');
  const near = svg.querySelector('.sky-near');
  if (!far || !near) return;
  const follow = { x: 1400, y: 1400, ease: 'out(3)' };
  const layers = [createAnimatable(far, follow), createAnimatable(near, follow)];
  const lean = (dx: number, dy: number) =>
    // The layers are inside the camera, so the shift is divided by the zoom to look the same at any zoom.
    [8, 24].forEach((reach, i) => {
      layers[i].x((dx * reach) / view.z);
      layers[i].y((dy * reach) / view.z);
    });
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const box = hero.getBoundingClientRect();
    lean(0.5 - (event.clientX - box.left) / box.width, 0.5 - (event.clientY - box.top) / box.height);
  });
  hero.addEventListener('pointerleave', () => lean(0, 0));
}

/** With a mouse, the name of the star nearest the pointer (within 24px) shows beside it. */
function nameOnHover(svg: SVGSVGElement, named: Star[]) {
  const layer = svg.querySelector<SVGGElement>('.sky-stars');
  const tip = svg.querySelector<SVGGElement>('.sky-tip');
  const text = tip?.querySelector('text');
  const plate = svg.parentElement;
  if (!layer || !tip || !text || !plate) return;
  let pointer: { x: number; y: number } | null = null;
  let frame = 0;
  const update = () => {
    frame = 0;
    // Through the stars' own layer, so the camera, the depth shift and the scroll turn are all counted.
    const toScreen = layer.getScreenCTM();
    const toSvg = svg.getScreenCTM()?.inverse();
    let best: { star: Star; at: DOMPoint } | undefined;
    let nearest = 24;
    // Names the chart already shows (Rigel in Orion, Sirius as Sopdet) get no tip.
    const shown = svg.querySelector('.sky-fig[data-active]')?.textContent ?? '';
    if (pointer && toScreen && toSvg) {
      for (const star of named) {
        if (shown.includes(star.name!)) continue;
        const at = new DOMPoint(star.x, star.y).matrixTransform(toScreen);
        const d = Math.hypot(at.x - pointer.x, at.y - pointer.y);
        if (d < nearest) [nearest, best] = [d, { star, at }];
      }
    }
    if (!best || !toSvg) {
      tip.style.opacity = '0';
      return;
    }
    // The tip is outside the camera, in the SVG's own units.
    const { x, y } = best.at.matrixTransform(toSvg);
    text.textContent = best.star.name!;
    text.setAttribute('x', String(x + best.star.size / 2 + 6));
    text.setAttribute('y', String(y - best.star.size / 2 - 6));
    tip.style.opacity = '1';
  };
  const queue = () => (frame ||= requestAnimationFrame(update));
  plate.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    queue();
  });
  plate.addEventListener('pointerleave', () => {
    pointer = null;
    queue();
  });
}
