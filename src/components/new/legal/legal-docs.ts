// The legal documents, as on the current pages: each is a Google Drive file shown in a preview iframe
// (see src/components/pages/legal-*/02-LegalDocument.astro). Update the Drive ids there and here together.
export interface LegalDocInfo {
  slug: string;
  title: string;
  group: 'App users' | 'Clients';
  driveId: string;
}

export const LEGAL_DOCS: LegalDocInfo[] = [
  { slug: 'privacy-policy', title: 'App User Privacy Policy', group: 'App users', driveId: '1l-8SRIMqlsIxXxVgF0wRURhIDFR4hNQb' },
  { slug: 'terms-and-conditions', title: 'App User Terms & Conditions', group: 'App users', driveId: '1ghhdccj9FZFNrYV-yAqbUgnJuFCmuSG5' },
  { slug: 'client-privacy-policy', title: 'Client Privacy Policy', group: 'Clients', driveId: '1IMhL1SLC09RkgqBbRfTLFuqWVtiPS-4k' },
  { slug: 'client-terms-conditions', title: 'Client Terms & Conditions', group: 'Clients', driveId: '1PimUf8PBHt-IAYP2cjQNc1vfqlsrfK60' },
  { slug: 'services-agreement-dpa', title: 'Services Agreement DPA', group: 'Clients', driveId: '1DvvvoKMSjMkqUUq61C8tm4dW0_o8jK_l' },
];

export const legalDoc = (slug: string) => {
  const doc = LEGAL_DOCS.find((d) => d.slug === slug);
  if (!doc) throw new Error(`Unknown legal document: ${slug}`);
  return doc;
};
export const previewUrl = (d: LegalDocInfo) => `https://drive.google.com/file/d/${d.driveId}/preview`;
export const viewUrl = (d: LegalDocInfo) => `https://drive.google.com/file/d/${d.driveId}/view`;
