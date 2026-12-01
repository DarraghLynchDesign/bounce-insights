// Form registry shared by the client script and the /api/forms endpoint.
//
// Each form maps to a HubSpot form (Forms API v3 "submit" endpoint). Form GUIDs are public identifiers
// (they appear in page source), so they can live in code; env vars override them per environment.

/** Webflow `data-name` values that identify each form in the ported markup */
export const FORM_KEYS = {
  demo: ['Book Demo Form'],
  'demo-floating': ['Floating Demo Form'],
  support: ['App Support Form'],
  newsletter: ['Footer Newsletter Form (Hubspot)', 'Newsletter Form'],
} as const;
export type FormKey = keyof typeof FORM_KEYS;

export interface FormTarget {
  /** HubSpot form GUID; null = not configured yet */
  hubspotFormId: string | null;
  /** Map our field names (Webflow input names) -> HubSpot internal property names */
  fieldMap: Record<string, string>;
  /** Fields that must be present (after mapping) */
  required: string[];
  /** Reject personal email domains server-side as well */
  workEmailOnly?: boolean;
}

export const FORM_TARGETS: Record<FormKey, FormTarget> = {
  // Already live on Webflow: posts straight to this HubSpot form
  newsletter: {
    hubspotFormId: '967c5a85-9e6a-4968-8182-9732b6c186d0',
    fieldMap: { email: 'email' },
    required: ['email'],
  },
  // Book a demo (contact page + CMS page footers). On Webflow this went to Webflow's form inbox.
  demo: {
    hubspotFormId: null, // HUBSPOT_FORM_DEMO
    fieldMap: {
      Name: 'firstname',
      'Work-Email': 'email',
      Telephone: 'phone',
      hear_about_bounce: 'hear_about_bounce',
      'Business Question': 'business_question',
      Message: 'message',
      'Current-Page': 'conversion_page',
    },
    required: ['email'],
    workEmailOnly: true,
  },
  'demo-floating': {
    hubspotFormId: null, // HUBSPOT_FORM_DEMO_FLOATING (falls back to HUBSPOT_FORM_DEMO)
    fieldMap: { name: 'firstname', Email: 'email', Phone: 'phone' },
    required: ['email'],
    workEmailOnly: true,
  },
  support: {
    hubspotFormId: null, // HUBSPOT_FORM_SUPPORT
    fieldMap: { Name: 'firstname', 'Work-Email': 'email', Message: 'message', 'Current-Page': 'conversion_page' },
    required: ['email', 'message'],
  },
};
