// DOM transforms shared by the Webflow -> Astro port scripts.
import { findAssetUrls, internalHref, rewriteAssetUrlsInText } from './lib.mjs';

const LBRACE = '\u0001LB\u0001';
const RBRACE = '\u0001RB\u0001';

export function pascal(s) {
  return s
    .replace(/^section[_-]?/, '')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('') || 'Section';
}

function revealDirection(style) {
  if (/translate3d\(-/.test(style)) return 'left';
  if (/translate3d\(\d+(\.\d+)?rem/.test(style) && !/translate3d\(0/.test(style)) return 'right';
  return 'up';
}

/** Mutates a cheerio selection: asset URLs, links, Webflow attributes, IX2 states, Astro escaping. */
export function cleanFragment($, $root) {
  const assetUrls = new Set();

  $root.find('*').addBack().each((_, el) => {
    if (!['tag', 'script', 'style'].includes(el.type)) return;
    const $el = $(el);
    const attribs = { ...el.attribs };

    // IX2 initial hidden states -> data-reveal (handled by src/scripts/reveal.ts)
    const style = attribs.style || '';
    if (attribs['data-w-id'] && /opacity:\s*0(?![.\d])/.test(style)) {
      $el.removeAttr('style');
      $el.attr('data-reveal', revealDirection(style));
    }

    for (const name of Object.keys(attribs)) {
      if (/^data-wf-|^data-w-id$|^data-turnstile/.test(name)) $el.removeAttr(name);
    }
    if (attribs['aria-current'] === 'page') $el.removeAttr('aria-current');
    // Invalid HTML emitted by Webflow: `for` on non-labels, `type` on <select>
    if (attribs.for !== undefined && el.tagName !== 'label') $el.removeAttr('for');
    if (el.tagName === 'select' && attribs.type !== undefined) $el.removeAttr('type');
    if ($el.hasClass('w--current')) $el.removeClass('w--current');

    for (const name of ['src', 'srcset', 'href', 'style', 'poster', 'data-src', 'content', 'action']) {
      const v = $el.attr(name);
      if (!v) continue;
      findAssetUrls(v).forEach((u) => assetUrls.add(u));
      let nv = rewriteAssetUrlsInText(v);
      if (name === 'href') nv = internalHref(nv);
      if (nv !== v) $el.attr(name, nv);
    }

    if (el.tagName === 'script' || el.tagName === 'style') {
      const code = $el.html() || '';
      findAssetUrls(code).forEach((u) => assetUrls.add(u));
      $el.text(rewriteAssetUrlsInText(code));
      $el.attr('is:inline', '');
    }
  });

  // Astro treats { } in text as expressions: escape them in text nodes (not inside script/style).
  $root.find('*').addBack().contents().each(function walk(_, node) {
    if (node.type === 'text' && node.parent && !['script', 'style'].includes(node.parent.tagName)) {
      node.data = node.data.replace(/\{/g, LBRACE).replace(/\}/g, RBRACE);
    }
  });

  return assetUrls;
}

export function serialize($, $el) {
  return $.html($el)
    .replaceAll(LBRACE, "{'{'}")
    .replaceAll(RBRACE, "{'}'}")
    .replace(/ is:inline=""/g, ' is:inline');
}

