// The hand-drawn highlighter swipe behind a phrase (see components/new/ui/Highlight.astro): two
// translucent pink marker passes with uneven edges and chisel-cut ends, darker where they overlap.
// Drawn at build time from a seed; the result is a CSS custom property used as the phrase's background
// by the global .n-hl class (styles/new/system.css).

/** The `--hl-ink` declaration for a highlight; vary the seed so several on a page don't look stamped. */
export function highlightStyle(seed = 1): string {
  let state = (seed * 7919) % 233280;
  const rnd = () => (state = (state * 9301 + 49297) % 233280) / 233280;
  const wobble = (n: number) => (rnd() - 0.5) * 2 * n;

  /** One marker pass across a 200 x 40 box: top edge at y0, bottom at y1, rising by `rise` to the right.
   *  Returns the filled stroke and its two long edges, where highlighter ink pools and reads darker. */
  const pass = (x0: number, x1: number, y0: number, y1: number, rise: number) => {
    const steps = 10;
    const top: string[] = [];
    const bottom: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const lift = rise * t;
      // The chisel tip cuts each end at an angle: the top edge starts and ends further right
      top.push(`${(x0 + 9 + (x1 - x0) * t).toFixed(1)} ${(y0 - lift + wobble(1)).toFixed(1)}`);
      bottom.push(`${(x0 + (x1 - x0 - 6) * t).toFixed(1)} ${(y1 - lift + wobble(1)).toFixed(1)}`);
    }
    const edge = (pts: string[]) =>
      `<path d='M${pts.join('L')}' fill='none' stroke='%23e14ed2' stroke-opacity='.28' stroke-width='1.6'/>`;
    return `<path d='M${top.join('L')}L${[...bottom].reverse().join('L')}Z' fill='%23e14ed2' fill-opacity='.44'/>${edge(top)}${edge(bottom)}`;
  };
  // Two passes, the second a little lower. Where they overlap is darkest, and the overlap's edges sit
  // above the x-height and just under the baseline, so they never read as a strikethrough.
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40' preserveAspectRatio='none'>` +
    pass(0, 190, 4, 33, 3 + wobble(1)) +
    pass(5, 196, 10, 37, 2 + wobble(1)) +
    `</svg>`;
  return `--hl-ink:url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
}

/** Turns the CMS's highlighted phrases (<span class="cs-highlight">) in an HTML string into highlighter
 *  marks. `next` hands out the seeds, so each phrase gets its own wobble. */
export function markHighlights(html: string, next: () => number): string {
  return html.replace(
    /<span class="cs-highlight">([\s\S]*?)<\/span>/g,
    (_, inner: string) => `<mark class="n-hl" style="${highlightStyle(next()).replace(/"/g, '&quot;')}">${inner}</mark>`,
  );
}
