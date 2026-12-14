// Cropped brand-colour client logos used on new-design quote cards and the homepage
// testimonials (made by scripts/new-design/make-card-logos.cjs), keyed by client slug.
const CARD_LOGOS: Record<string, string> = {
  'coca-cola-hbc': 'coca-cola',
  diageo: 'diageo',
  kerry: 'kerry',
  'kerry-group': 'kerry',
  'pernod-ricard': 'pernod-ricard',
  'marks-and-spencer': 'marks-and-spencer',
  'marks-spencer': 'marks-and-spencer',
  tropicana: 'tropicana',
};

/** The card logo for a client, or null when there isn't one (show the client's name instead). */
export const clientLogo = (slug?: string | null): string | null =>
  slug && CARD_LOGOS[slug] ? `/assets/new/logos/${CARD_LOGOS[slug]}.png` : null;

/** Strip the quote marks a testimonial was stored with. */
export const cleanQuote = (quote: string): string => quote.trim().replace(/^["“]|["”]$/g, '');

/** "Role, Client", unless the role already names the client ("Head of Product, Coca-Cola"). */
export function quoteRole(role: string, clientName?: string | null): string {
  if (!clientName) return role;
  const words = clientName.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  return words.some((w) => role.toLowerCase().includes(w)) ? role : `${role}, ${clientName}`;
}
