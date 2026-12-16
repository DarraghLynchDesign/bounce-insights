// Every "Book a demo" in the new design leads to the contact page, the one place with the form, and
// carries the page it was clicked on: /contact?from=/case-studies/heineken. The form sends its own URL to
// HubSpot with each submission (scripts/forms.ts), so a lead still shows the page it started from, and
// GA's page_location for /contact shows the same.
import { newHref, toCurrentPath } from './design';

export function demoHref(pathname: string) {
  const contact = newHref('/contact');
  const from = toCurrentPath(pathname);
  if (from === '/contact') return contact;
  return `${contact}?from=${from.split('/').map(encodeURIComponent).join('/')}`;
}

/** The closing line under the spiral CTA on business question and insight pages, from their CMS CTA copy. */
export function ctaText(cta: { heading: string; support: string | null }) {
  const heading = cta.heading.trim().replace(/([^.!?])$/, '$1.');
  return [heading, cta.support?.trim()].filter(Boolean).join(' ');
}
