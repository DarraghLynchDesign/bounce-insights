// POST /api/forms: validates a lead form submission and forwards it to HubSpot (Forms API v3).
// Runs as a Vercel function; everything else on the site is static.
import type { APIRoute } from 'astro';
import { FORM_TARGETS, type FormKey } from '../../lib/forms';
import { SITE } from '../../lib/site';

export const prerender = false;

const PERSONAL = /@(gmail|googlemail|yahoo|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|gmx|zoho|yandex|mail|ymail|hey)\.[a-z.]+$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function formIdFor(key: FormKey): string | null {
  const env = import.meta.env;
  const override: Record<FormKey, string | undefined> = {
    newsletter: env.HUBSPOT_FORM_NEWSLETTER,
    demo: env.HUBSPOT_FORM_DEMO,
    'demo-floating': env.HUBSPOT_FORM_DEMO_FLOATING || env.HUBSPOT_FORM_DEMO,
    support: env.HUBSPOT_FORM_SUPPORT,
  };
  return override[key] || FORM_TARGETS[key].hubspotFormId;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let payload: { form?: string; fields?: Record<string, string>; context?: Record<string, string> };
  try {
    payload = await request.json();
  } catch {
    return json(400, { ok: false, error: 'invalid_json' });
  }

  const key = payload.form as FormKey;
  const target = FORM_TARGETS[key];
  if (!target) return json(400, { ok: false, error: 'unknown_form' });

  const fields = payload.fields ?? {};
  // Honeypot filled -> pretend success so bots learn nothing
  if (fields.company_website) return json(200, { ok: true });

  // Cloudflare Turnstile verification (only when TURNSTILE_SECRET_KEY is configured)
  const turnstileSecret = import.meta.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    const token = fields['cf-turnstile-response'];
    if (!token) return json(400, { ok: false, error: 'captcha_required' });
    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: turnstileSecret, response: token, ...(clientAddress ? { remoteip: clientAddress } : {}) }),
    }).then((r) => r.json() as Promise<{ success: boolean }>);
    if (!verify.success) return json(400, { ok: false, error: 'captcha_failed' });
  }

  const mapped: { name: string; value: string }[] = [];
  for (const [ours, hubspot] of Object.entries(target.fieldMap)) {
    let value = (fields[ours] ?? '').toString().trim().slice(0, 5000);
    if (/^choose one$/i.test(value)) value = ''; // unselected <select> placeholder
    if (value) mapped.push({ name: hubspot, value });
  }
  const get = (n: string) => mapped.find((f) => f.name === n)?.value ?? '';
  for (const req of target.required) {
    if (!get(req)) return json(422, { ok: false, error: `missing_${req}` });
  }
  if (!EMAIL.test(get('email'))) return json(422, { ok: false, error: 'invalid_email' });
  if (target.workEmailOnly && PERSONAL.test(get('email'))) return json(422, { ok: false, error: 'work_email_required' });

  const formId = formIdFor(key);
  const portalId = import.meta.env.HUBSPOT_PORTAL_ID || SITE.hubspotPortalId;
  if (!formId) {
    // Fail loudly rather than dropping a lead: the client shows the form's error state.
    console.error(`[forms] No HubSpot form configured for "${key}". Set HUBSPOT_FORM_* env vars.`);
    return json(503, { ok: false, error: 'form_not_configured' });
  }

  const ctx = payload.context ?? {};
  const body = {
    fields: mapped.map((f) => ({ objectTypeId: '0-1', ...f })),
    context: {
      pageUri: ctx.pageUri?.slice(0, 2000),
      pageName: ctx.pageName?.slice(0, 500),
      ...(ctx.hutk ? { hutk: ctx.hutk } : {}),
      ...(clientAddress ? { ipAddress: clientAddress } : {}),
    },
  };

  const res = await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${portalId}/${formId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error(`[forms] HubSpot rejected "${key}" submission: ${res.status} ${await res.text()}`);
    return json(502, { ok: false, error: 'upstream_error' });
  }
  return json(200, { ok: true });
};
