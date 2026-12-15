// Team spiral: headshots are born on a ring and carried out along a logarithmic spiral, growing as
// they go, as if the ring were flinging them off. The faces come from TeamSpiral.astro.
//
// Each face sits at a continuous slot n along the spiral (0 = on the ring, N = past the edge), at
// radius R0 * growth^n and angle theta0 + n * step, with a diameter proportional to its radius. A log
// spiral scaled up is the same curve turned, so when a face leaves the frame it is reborn on the ring
// and the loop never shows a seam. Advancing the phase moves every face one slot further out.
//
// Two ways in:
//  - mountSpiral(root): self-contained (the closing CTA). The ring is drawn round [data-spiral-centre]
//    and scrolling plus an idle drift advance the phase.
//  - createSpiral(anchor, ...): driven by another animation (the How it works wheel), which sets the
//    ring, the centre, a zoom and an overall opacity every frame.

const FADE_IN = 1.4; // slots after birth over which a face fades in
const SHARPEN = 2.6; // slots after birth over which it comes into focus
const BLUR = 0.1; // blur at birth, as a fraction of the face's diameter
const FADE_OUT = 0.6; // slots before rebirth over which it fades out (by then it is out of frame)
const MAX_BASE = 360; // cap on the faces' layout size, px
const EASE = 2.2; // how quickly the spiral catches up with its target, 1/s
const INTRO = 0.7; // seconds for each face's entrance
const STILL_PHASE = 0.45; // resting position with reduced motion

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The visible box, in px from the spiral's centre */
export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface SpiralOptions {
  /** Turns of the spiral arm across all faces */
  turns?: number;
  /** Face diameter as a fraction of its distance from the centre */
  size?: number;
  /** The last slot sits this far past the furthest corner of the bounds */
  outer?: number;
  /** Where faces are born, in radians (0 = 3 o'clock, -PI/2 = 12 o'clock) */
  birth?: number;
  /** Show only this many faces, a different set on every load (default: everyone) */
  count?: number;
}

export interface DrawOptions {
  /** Zoom on the whole picture (the wheel zooming out) */
  scale?: number;
  /** Overall opacity */
  alpha?: number;
  /** Seconds since the faces started to enter; leave out for no entrance */
  intro?: number;
  /** Reduced motion: no easing */
  still?: boolean;
}

export function createSpiral(anchor: HTMLElement, opts: SpiralOptions = {}) {
  let faces = [...anchor.querySelectorAll<HTMLElement>('[data-spiral-face]')];
  if (opts.count && opts.count < faces.length) {
    for (let i = faces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [faces[i], faces[j]] = [faces[j], faces[i]];
    }
    faces.slice(opts.count).forEach((f) => f.remove());
    faces = faces.slice(0, opts.count);
  }
  const label = anchor.querySelector<HTMLElement>('[data-spiral-label]');
  const N = faces.length;
  const TURNS = opts.turns ?? 3;
  const SIZE = opts.size ?? 0.2;
  const OUTER = opts.outer ?? 1.2;
  const theta0 = opts.birth ?? -Math.PI / 2;
  const step = (Math.PI * 2 * TURNS) / N;

  let R0 = 200;
  let growth = 1.07;
  let base = 200;
  let bounds: Bounds = { minX: -500, maxX: 500, minY: -500, maxY: 500 };
  let phase = 0;
  let hovered = -1;
  let labelW = 0;
  let labelH = 0;
  let hidden = false;

  // Per face: image loaded (0..1, eased in) and the last values written, to skip redundant writes
  const imgs = faces.map((f) => f.querySelector('img'));
  const loaded = faces.map(() => 0);
  const shown = faces.map(() => 0);
  const zs = faces.map(() => -1);
  const blurs = faces.map(() => '');
  const hits = faces.map(() => false);

  imgs.forEach((img, i) => {
    if (!img) return;
    const done = () => (loaded[i] = 1);
    if (img.complete && img.naturalWidth) done();
    else img.addEventListener('load', done, { once: true });
  });

  function enter(i: number) {
    hovered = i;
    faces.forEach((f, k) => f.classList.toggle('is-hovered', k === i));
    if (!label) return;
    label.querySelector('[data-spiral-label-name]')!.textContent = faces[i].dataset.name ?? '';
    label.querySelector('[data-spiral-label-role]')!.textContent = faces[i].dataset.role ?? '';
    label.hidden = false;
    labelW = label.offsetWidth;
    labelH = label.offsetHeight;
  }
  function leave() {
    faces[hovered]?.classList.remove('is-hovered');
    hovered = -1;
    if (label) label.hidden = true;
  }
  faces.forEach((f, i) => {
    f.addEventListener('pointerenter', () => enter(i));
    f.addEventListener('pointerleave', () => hovered === i && leave());
  });

  return {
    count: N,
    /** True while a face is hovered (callers pause their drift) */
    get hovered() {
      return hovered >= 0;
    },
    /** How far the spiral has turned, in degrees: for a ring decoration that turns with it */
    get turnDeg() {
      return (phase * step * 180) / Math.PI;
    },

    /** Start fetching the photos */
    load() {
      for (const img of imgs) if (img?.dataset.src && !img.getAttribute('src')) img.src = img.dataset.src;
    },

    /** r0: the ring's radius; b: the visible box. Faces are laid out at their largest size and only
     *  ever scaled down, so the photos stay sharp. */
    layout(r0: number, b: Bounds) {
      R0 = r0;
      bounds = b;
      const far = Math.max(
        Math.hypot(b.minX, b.minY),
        Math.hypot(b.maxX, b.minY),
        Math.hypot(b.minX, b.maxY),
        Math.hypot(b.maxX, b.maxY),
      );
      growth = Math.max((far * OUTER) / R0, 1.5) ** (1 / N);
      base = Math.min(Math.ceil(SIZE * R0 * growth ** N), MAX_BASE);
      anchor.style.setProperty('--spiral-base', `${base}px`);
    },

    /** Ease towards slot `target` (or jump there) */
    advance(dt: number, target: number, jump = false) {
      phase = jump ? target : phase + (target - phase) * (1 - Math.exp(-dt * EASE));
    },

    draw(dt: number, { scale = 1, alpha = 1, intro = Infinity, still = false }: DrawOptions = {}) {
      if (alpha <= 0.001) {
        if (!hidden) {
          anchor.style.visibility = 'hidden';
          hidden = true;
          if (hovered >= 0) leave();
        }
        return;
      }
      if (hidden) {
        anchor.style.visibility = '';
        hidden = false;
      }

      for (let i = 0; i < N; i++) {
        const face = faces[i];
        const n = mod(i + phase, N);
        const r = R0 * scale * growth ** n;
        const a = theta0 + n * step;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;

        shown[i] += (loaded[i] - shown[i]) * (still ? 1 : 1 - Math.exp(-dt * 6));
        const entered = easeOut((intro - 0.15 - n * 0.035) / INTRO);
        const size = SIZE * r * (0.6 + 0.4 * entered) * (i === hovered ? 1.08 : 1);
        const s = Math.max(size / base, 0.001);
        const o = smoothstep(0, FADE_IN, n) * (1 - smoothstep(N - FADE_OUT, N, n)) * shown[i] * entered * alpha;

        face.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
        face.style.opacity = o.toFixed(3);

        // Out of focus on the ring, sharp once clear of it (blur is in the face's own, unscaled px)
        const blurPx = (1 - smoothstep(0, SHARPEN, n)) * size * BLUR;
        const blur = blurPx > 0.3 ? `blur(${(blurPx / s).toFixed(1)}px)` : 'none';
        if (blur !== blurs[i]) face.style.filter = blurs[i] = blur;

        const z = Math.floor(n) + 1; // further out = nearer the viewer
        if (z !== zs[i]) face.style.zIndex = String((zs[i] = z));

        const hit = o > 0.6;
        if (hit !== hits[i]) {
          face.style.pointerEvents = (hits[i] = hit) ? 'auto' : '';
          if (!hit && i === hovered) leave();
        }

        if (i === hovered && label) {
          // Below the face, or above it near the bottom edge; kept inside the box sideways
          const edge = 8;
          const below = y + size / 2 + 10;
          const ly = below + labelH > bounds.maxY - edge ? y - size / 2 - 10 - labelH : below;
          const lx = Math.min(Math.max(x, bounds.minX + labelW / 2 + edge), bounds.maxX - labelW / 2 - edge);
          label.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translateX(-50%)`;
          label.style.zIndex = String(z + N);
        }
      }
    },
  };
}

/** A self-contained spiral round [data-spiral-centre], inside an element with data-team-spiral.
 *  Settings on that element: data-count, data-turns, data-size, data-outer, data-drift (idle drift,
 *  slots per second), data-scroll (slots advanced while it scrolls through the viewport), data-gap
 *  (px between the centre's corners and the ring). [data-spiral-turn] is turned with the faces. */
export function mountSpiral(root: HTMLElement) {
  const anchor = root.querySelector<HTMLElement>('[data-spiral-anchor]');
  const centre = root.querySelector<HTMLElement>('[data-spiral-centre]');
  const turnEl = root.querySelector<HTMLElement>('[data-spiral-turn]');
  if (!anchor || !centre || !anchor.querySelector('[data-spiral-face]')) return;

  const setting = (key: string, fallback: number) => {
    const v = parseFloat(root.dataset[key] ?? '');
    return Number.isFinite(v) ? v : fallback;
  };
  const DRIFT = setting('drift', 0.18);
  const SCROLL = setting('scroll', 1.2);
  const GAP = setting('gap', 32);
  const spiral = createSpiral(anchor, {
    count: setting('count', 0),
    turns: setting('turns', 2),
    size: setting('size', 0.2),
    outer: setting('outer', 1.2),
  });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let drift = 0;
  let scrollSlots = 0;
  let introAt = -1;
  let raf = 0;
  let last = 0;

  function measure() {
    const box = (anchor!.offsetParent ?? root).getBoundingClientRect();
    const c = centre!.getBoundingClientRect();
    const gap = Math.min(GAP, box.width * 0.06);
    const r0 = Math.max(Math.hypot(c.width / 2, c.height / 2) + gap, 80);
    const ax = c.left + c.width / 2 - box.left;
    const ay = c.top + c.height / 2 - box.top;
    anchor!.style.left = `${ax}px`;
    anchor!.style.top = `${ay}px`;
    root.style.setProperty('--spiral-ring', `${(r0 * 2).toFixed(1)}px`);
    spiral.layout(r0, { minX: -ax, maxX: box.width - ax, minY: -ay, maxY: box.height - ay });
    if (!raf) draw(0, performance.now());
  }

  function onScroll() {
    const rect = root.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = (vh - rect.top) / (rect.height + vh); // 0 as it enters the viewport, 1 as it leaves
    scrollSlots = Math.min(Math.max(p, 0), 1) * SCROLL;
  }

  function draw(dt: number, now: number) {
    const still = reduced.matches;
    if (!still && !spiral.hovered) drift += DRIFT * dt;
    spiral.advance(dt, still ? STILL_PHASE : drift + scrollSlots, still);
    if (turnEl) turnEl.style.rotate = `${spiral.turnDeg.toFixed(2)}deg`;
    spiral.draw(dt, { still, intro: still ? Infinity : introAt < 0 ? 0 : (now - introAt) / 1000 });
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    draw(dt, now);
  }

  // Fetch the photos a little before the section arrives; animate only while it is on screen
  new IntersectionObserver(
    (entries, obs) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      spiral.load();
      obs.disconnect();
    },
    { rootMargin: '100% 0px' },
  ).observe(root);
  new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      if (introAt < 0) introAt = performance.now();
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }).observe(root);

  new ResizeObserver(measure).observe(root);
  new ResizeObserver(measure).observe(centre);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  measure();
}
