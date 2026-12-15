// "Bounce it" spiral: team headshots are born on the orbit ring and carried out along a logarithmic
// spiral, growing as they go, as if the flywheel were flinging them off.
//
// Each face sits at a continuous slot n along the spiral (0 = on the ring, N = off-screen), at
// radius R0 * growth^n with a diameter proportional to that radius. Because a log spiral scaled up
// is the same curve rotated, the picture is self-similar: when a face leaves the screen it is reborn
// on the ring and the loop never shows a seam. Scrolling and an idle drift both advance n.
//
// Two motions, blended by `spin` (data-mode on the section):
//  - orbit (spin 1): the spiral stays put and faces travel along it, spinning off the ring
//  - zoom  (spin 0): faces slide straight outwards and the spiral itself appears to turn

const TURNS = 3; // turns of the spiral arm across all faces
const SIZE = 0.2; // face diameter as a fraction of its distance from the centre
const FADE_IN = 1.4; // slots after birth over which a face fades in
const SHARPEN = 2.6; // slots after birth over which it comes into focus
const BLUR = 0.1; // blur at birth, as a fraction of the face's diameter
const FADE_OUT = 0.6; // slots before rebirth over which it fades out (by then it is off-screen)
const OUTER = 1.3; // the last slot sits this many half-diagonals from the centre
const RING_GAP = 36; // px between the centre copy's corners and the ring (less on narrow screens)
const MAX_BASE = 420; // cap on the faces' layout size, px
const DRIFT = 0.45; // idle drift, slots per second
const SCROLL = 8; // slots advanced while the section scrolls through the viewport
const EASE = 3.5; // how quickly the spiral catches up with scrolling, 1/s
const INTRO = 0.7; // seconds for each face's entrance
const STILL_PHASE = 0.45; // resting position for reduced motion

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3;
const mod = (a: number, n: number) => ((a % n) + n) % n;

function mount(root: HTMLElement) {
  const sticky = root.querySelector<HTMLElement>('[data-bis-sticky]');
  const centre = root.querySelector<HTMLElement>('[data-bis-centre]');
  const ring = root.querySelector<SVGSVGElement>('[data-bis-ring]');
  const ringSpin = root.querySelector<SVGGElement>('[data-bis-ring-spin]');
  const label = root.querySelector<HTMLElement>('[data-bis-label]');
  const faces = [...root.querySelectorAll<HTMLElement>('[data-bis-face]')];
  const N = faces.length;
  if (!sticky || !centre || !ring || !ringSpin || !N) return;

  const step = (Math.PI * 2 * TURNS) / N;
  const theta0 = -Math.PI / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let R0 = 200;
  let growth = 1.07;
  let base = 200;
  let drift = 0;
  let scrollSlots = 0;
  let phase = 0;
  let spin = root.dataset.mode === 'zoom' ? 0 : 1;
  let turn = 0; // whole-pattern rotation accumulated by the orbit motion
  let ringTurn = 0;
  let hovered = -1;
  let halfW = 0;
  let halfH = 0;
  let labelW = 0;
  let labelH = 0;
  let introAt = -1;
  let raf = 0;
  let last = 0;

  // Per-face state: image loaded (0..1, eased), last values written (to skip redundant style writes)
  const loaded = faces.map(() => 0);
  const shown = faces.map(() => 0);
  const zs = faces.map(() => -1);
  const blurs = faces.map(() => '');
  const hits = faces.map(() => true);
  const imgs = faces.map((f) => f.querySelector('img'));

  imgs.forEach((img, i) => {
    if (!img) return;
    const done = () => (loaded[i] = 1);
    if (img.complete && img.naturalWidth) done();
    else img.addEventListener('load', done, { once: true });
  });

  function loadImages() {
    for (const img of imgs) {
      if (img?.dataset.src && !img.getAttribute('src')) img.src = img.dataset.src;
    }
  }

  function measure() {
    const w = sticky!.clientWidth;
    const h = sticky!.clientHeight;
    halfW = w / 2;
    halfH = h / 2;
    const c = centre!.getBoundingClientRect();
    R0 = Math.max(Math.hypot(c.width / 2, c.height / 2) + Math.min(RING_GAP, w * 0.06), 80);
    const outer = (Math.hypot(w, h) / 2) * OUTER;
    growth = Math.max(outer / R0, 1.5) ** (1 / N);
    // Lay faces out at their largest size and only ever scale them down, so photos stay sharp
    base = Math.min(Math.ceil(SIZE * R0 * growth ** N), MAX_BASE);
    root.style.setProperty('--bis-base', `${base}px`);
    root.style.setProperty('--bis-ring', `${R0 * 2}px`);
    const pad = 16;
    ring!.setAttribute('viewBox', `${-R0 - pad} ${-R0 - pad} ${2 * (R0 + pad)} ${2 * (R0 + pad)}`);
    ring!.style.width = ring!.style.height = `${2 * (R0 + pad)}px`;
    ring!.querySelector('circle')?.setAttribute('r', String(R0));
    ring!.querySelectorAll<SVGGElement>('[data-bis-arrow]').forEach((g, k, all) => {
      const a = theta0 + (k / all.length) * Math.PI * 2 + 0.35;
      const deg = (a * 180) / Math.PI + 90; // tangent, pointing clockwise
      g.setAttribute('transform', `translate(${R0 * Math.cos(a)} ${R0 * Math.sin(a)}) rotate(${deg})`);
    });
  }

  function onScroll() {
    const rect = root.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = (vh - rect.top) / (rect.height + vh); // 0 as the section enters, 1 as it leaves
    scrollSlots = Math.min(Math.max(p, 0), 1) * SCROLL;
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    const still = reduced.matches;
    if (introAt < 0) introAt = now;

    if (!still && root.dataset.auto !== 'off' && hovered < 0) drift += DRIFT * dt;
    const target = still ? STILL_PHASE : drift + scrollSlots;
    const before = phase;
    phase = still ? target : phase + (target - phase) * (1 - Math.exp(-dt * EASE));
    const moved = phase - before;

    const wantSpin = root.dataset.mode === 'zoom' ? 0 : 1;
    spin = still ? wantSpin : spin + (wantSpin - spin) * (1 - Math.exp(-dt * 5));
    // Orbit motion = the zoom pattern turned by `turn`; integrating keeps mode switches seamless
    turn += spin * moved * step;
    // The ring turns with the faces it is shedding: clockwise in orbit, with the spiral in zoom
    ringTurn += moved * step * (2 * spin - 1);
    ringSpin!.setAttribute('transform', `rotate(${(ringTurn * 180) / Math.PI})`);
    ring!.classList.toggle('is-ccw', spin < 0.5);

    const intro = (now - introAt) / 1000;
    for (let i = 0; i < N; i++) {
      const face = faces[i];
      const n = mod(i + phase, N);
      const r = R0 * growth ** n;
      const a = theta0 + i * step + turn;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;

      shown[i] += (loaded[i] - shown[i]) * (still ? 1 : 1 - Math.exp(-dt * 6));
      const enter = still ? 1 : easeOut((intro - 0.15 - n * 0.035) / INTRO);
      const size = SIZE * r * (0.6 + 0.4 * enter) * (i === hovered ? 1.08 : 1);
      const s = Math.max(size / base, 0.001);
      const alpha = smoothstep(0, FADE_IN, n) * (1 - smoothstep(N - FADE_OUT, N, n)) * shown[i] * enter;

      face.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      face.style.opacity = alpha.toFixed(3);

      // Out of focus on the ring, sharp once clear of it (blur is in the face's own, unscaled px)
      const blurPx = (1 - smoothstep(0, SHARPEN, n)) * size * BLUR;
      const blur = blurPx > 0.3 ? `blur(${(blurPx / s).toFixed(1)}px)` : 'none';
      if (blur !== blurs[i]) face.style.filter = blurs[i] = blur;

      const z = Math.floor(n) + 1; // further out = nearer the viewer
      if (z !== zs[i]) face.style.zIndex = String((zs[i] = z));

      const hit = alpha > 0.6;
      if (hit !== hits[i]) {
        face.style.pointerEvents = (hits[i] = hit) ? '' : 'none';
        if (!hit && i === hovered) leave();
      }

      if (i === hovered && label) {
        // Below the face, or above it near the bottom edge; kept inside the viewport sideways
        const edge = 8;
        const below = y + size / 2 + 10;
        const ly = below + labelH > halfH - edge ? y - size / 2 - 10 - labelH : below;
        const lx = Math.min(Math.max(x, -halfW + labelW / 2 + edge), halfW - labelW / 2 - edge);
        label.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translateX(-50%)`;
        label.style.zIndex = String(z + N);
      }
    }
  }

  function enter(i: number) {
    hovered = i;
    faces.forEach((f, k) => f.classList.toggle('is-hovered', k === i));
    if (!label) return;
    const nameEl = label.querySelector('[data-bis-label-name]');
    const roleEl = label.querySelector('[data-bis-label-role]');
    if (nameEl) nameEl.textContent = faces[i].dataset.name ?? '';
    if (roleEl) roleEl.textContent = faces[i].dataset.role ?? '';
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

  const start = () => {
    if (raf) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  // Fetch the photos a little before the section arrives; animate only while it is on screen
  new IntersectionObserver(
    (entries, obs) => {
      if (entries.some((e) => e.isIntersecting)) {
        loadImages();
        obs.disconnect();
      }
    },
    { rootMargin: '100% 0px' },
  ).observe(root);
  new IntersectionObserver((entries) => (entries.some((e) => e.isIntersecting) ? start() : stop())).observe(
    sticky,
  );

  new ResizeObserver(() => measure()).observe(sticky);
  new ResizeObserver(() => measure()).observe(centre);
  window.addEventListener('scroll', onScroll, { passive: true });
  measure();
  onScroll();
}

document.querySelectorAll<HTMLElement>('[data-bounce-spiral]').forEach(mount);
