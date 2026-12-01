// Cookie consent (orestbida/cookieconsent v3) wired to Google Consent Mode v2.
// Ported from the Webflow site footer code; HubSpot tracking is gated on the "analytics" category.
import * as CookieConsent from 'vanilla-cookieconsent'; // eslint-disable-line

type Gtag = (...args: unknown[]) => void;

function updateGoogleConsent() {
  const analytics = CookieConsent.acceptedCategory('analytics');
  const marketing = CookieConsent.acceptedCategory('marketing');
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: Gtag };
  w.dataLayer = w.dataLayer || [];
  w.gtag?.('consent', 'update', {
    analytics_storage: analytics ? 'granted' : 'denied',
    ad_storage: marketing ? 'granted' : 'denied',
    ad_user_data: marketing ? 'granted' : 'denied',
    ad_personalization: marketing ? 'granted' : 'denied',
  });
  w.dataLayer.push({
    event: 'cookie_consent_update',
    analytics_consent: analytics ? 'granted' : 'denied',
    marketing_consent: marketing ? 'granted' : 'denied',
  });
}

CookieConsent.run({
  guiOptions: {
    consentModal: { layout: 'box', position: 'bottom center', equalWeightButtons: true, flipButtons: false },
    preferencesModal: { layout: 'box', position: 'right', equalWeightButtons: true, flipButtons: false },
  },
  categories: {
    necessary: { enabled: true, readOnly: true },
    analytics: {},
    marketing: {},
  },
  language: {
    default: 'en',
    translations: {
      en: {
        consentModal: {
          title: 'We use cookies',
          description:
            'We use necessary cookies to make this website work. With your permission, we also use analytics cookies to understand site performance and marketing cookies to improve campaigns.',
          acceptAllBtn: 'Accept all',
          acceptNecessaryBtn: 'Reject optional',
          showPreferencesBtn: 'Manage preferences',
        },
        preferencesModal: {
          title: 'Cookie preferences',
          acceptAllBtn: 'Accept all',
          acceptNecessaryBtn: 'Reject optional',
          savePreferencesBtn: 'Save preferences',
          closeIconLabel: 'Close preferences',
          sections: [
            { title: 'Cookie usage', description: 'Choose which optional cookies this website can use.' },
            {
              title: 'Necessary cookies',
              description: 'These cookies are required for the website to work and cannot be switched off.',
              linkedCategory: 'necessary',
            },
            {
              title: 'Analytics cookies',
              description: 'These help us understand how visitors use the website so we can improve the experience.',
              linkedCategory: 'analytics',
            },
            {
              title: 'Marketing cookies',
              description: 'These help us measure and improve marketing activity.',
              linkedCategory: 'marketing',
            },
          ],
        },
      },
    },
  },
  onFirstConsent: updateGoogleConsent,
  onConsent: updateGoogleConsent,
  onChange: updateGoogleConsent,
});
