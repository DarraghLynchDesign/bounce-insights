// Design comparison: the current site lives at its normal URLs; the proposed redesign lives under
// NEW_PREFIX (e.g. /case-studies/heineken <-> /new/case-studies/heineken). The header switcher uses
// these helpers to jump between the two versions of the same page.
//
// Turn the switcher off (e.g. at launch) with PUBLIC_DESIGN_SWITCHER=false.

export const NEW_PREFIX = '/new';

/** Pages that exist in the new design. Add a pattern here when a page is redesigned. */
const NEW_DESIGN_PAGES: RegExp[] = [
  /^\/$/,
  /^\/contact$/,
  /^\/clients$/,
  /^\/case-studies\/[^/]+$/,
  /^\/about-us$/,
  /^\/why-choose-bounce$/,
  /^\/business-questions(\/[^/]+)?$/,
  /^\/business-question\/[^/]+$/,
  /^\/insights\/[^/]+$/,
  /^\/insight\/[^/]+$/,
  /^\/blog(\/[^/]+)?$/,
  /^\/guides(\/[^/]+)?$/,
  /^\/legal\/[^/]+$/,
  /^\/app-support$/,
  // New page type in the redesign, with no current-design version yet
  /^\/compare(\/[^/]+)?$/,
  /^\/ai-market-research$/,
];

export const switcherEnabled = import.meta.env.PUBLIC_DESIGN_SWITCHER !== 'false';

const clean = (path: string) => (path.replace(/\/+$/, '') || '/');

export function isNewDesignPath(path: string) {
  const p = clean(path);
  return p === NEW_PREFIX || p.startsWith(NEW_PREFIX + '/');
}

/** The current-design path for any page (strips the /new prefix). */
export function toCurrentPath(path: string) {
  const p = clean(path);
  return isNewDesignPath(p) ? clean(p.slice(NEW_PREFIX.length)) : p;
}

export function hasNewDesign(path: string) {
  const p = toCurrentPath(path);
  return NEW_DESIGN_PAGES.some((re) => re.test(p));
}

/** The new-design path for a page, or null when that page hasn't been redesigned yet. */
export function toNewPath(path: string) {
  const p = toCurrentPath(path);
  if (!hasNewDesign(p)) return null;
  return p === '/' ? NEW_PREFIX : NEW_PREFIX + p;
}

/**
 * Link to use for an internal href inside the new design: stays in the new design when the target has
 * been redesigned, otherwise falls back to the current page.
 */
export function newHref(href: string) {
  const [path, hash] = href.split('#');
  const target = toNewPath(path || '/');
  return (target ?? path) + (hash ? `#${hash}` : '');
}
