// Client side of every lead form. Forms keep their Webflow markup (.w-form wrapper with
// .w-form-done / .w-form-fail siblings); submissions go to /api/forms, which forwards to HubSpot.
import { FORM_KEYS, type FormKey } from '../lib/forms';

const PERSONAL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.ie', 'hotmail.com', 'hotmail.co.uk',
  'outlook.com', 'live.com', 'live.ie', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me',
  'protonmail.com', 'gmx.com', 'gmx.net', 'zoho.com', 'yandex.com', 'mail.com', 'ymail.com', 'hey.com',
]);
const SUPPORT_URL = '/app-support';
const HONEYPOT = 'company_website';

const isPersonal = (v: string) => PERSONAL_DOMAINS.has((v.split('@')[1] || '').trim().toLowerCase());

function cookie(name: string) {
  return document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1] ?? '';
}

/** Work-email nudge + hard block on demo forms (ported from the Webflow site footer code). */
function attachWorkEmailCheck(email: HTMLInputElement) {
  const msg = document.createElement('div');
  msg.className = 'wemail-msg';
  msg.setAttribute('role', 'status');
  msg.setAttribute('aria-live', 'polite');
  email.insertAdjacentElement('afterend', msg);

  const personalNow = () => email.value.includes('@') && isPersonal(email.value);
  const show = (kind: 'hint' | 'error') => {
    msg.innerHTML =
      kind === 'hint'
        ? `Looks like this is a personal email address. If your query is about the Bounce app, our support team can help faster — head to our <a href="${SUPPORT_URL}">support form</a>.`
        : `Please use your work email to book a demo. Looking for help with the Bounce app? Head to our <a href="${SUPPORT_URL}">support form</a>.`;
    msg.classList.remove('is-hint', 'is-error');
    msg.classList.add(`is-${kind}`, 'is-visible');
    if (kind === 'error') {
      email.classList.add('wemail-invalid');
      email.setAttribute('aria-invalid', 'true');
    }
  };
  const clear = () => {
    msg.classList.remove('is-visible', 'is-hint', 'is-error');
    email.classList.remove('wemail-invalid');
    email.removeAttribute('aria-invalid');
  };
  email.addEventListener('blur', () => (personalNow() ? !msg.classList.contains('is-error') && show('hint') : clear()));
  email.addEventListener('input', () => !personalNow() && clear());

  return () => {
    if (!personalNow()) return true;
    show('error');
    email.focus();
    return false;
  };
}

function formKey(form: HTMLFormElement): FormKey | null {
  const name = form.dataset.name || form.getAttribute('name') || '';
  return (Object.entries(FORM_KEYS).find(([, names]) => (names as readonly string[]).includes(name))?.[0] as FormKey) ?? null;
}

const TURNSTILE_SITE_KEY = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY as string | undefined;
let turnstileLoading: Promise<void> | null = null;
function loadTurnstile() {
  turnstileLoading ??= new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    s.async = true;
    s.onload = () => resolve();
    document.head.appendChild(s);
  });
  return turnstileLoading;
}

export function initForms() {
  document.querySelectorAll<HTMLFormElement>('.w-form form, form[data-form]').forEach((form) => {
    const key = (form.dataset.form as FormKey) || formKey(form);
    if (!key) return;
    const wrapper = form.closest('.w-form') ?? form.parentElement!;
    const done = wrapper.querySelector<HTMLElement>('.w-form-done');
    const fail = wrapper.querySelector<HTMLElement>('.w-form-fail');
    const submit = form.querySelector<HTMLInputElement | HTMLButtonElement>('[type="submit"]');
    const submitLabel = submit instanceof HTMLInputElement ? submit.value : submit?.textContent ?? '';

    form.setAttribute('method', 'post');
    form.setAttribute('action', '/api/forms');
    form.noValidate = false;

    // Honeypot: real users never see or fill this
    const trap = document.createElement('input');
    Object.assign(trap, { type: 'text', name: HONEYPOT, tabIndex: -1, autocomplete: 'off' });
    trap.setAttribute('aria-hidden', 'true');
    trap.style.cssText = 'position:absolute;left:-10000px;width:1px;height:1px;opacity:0;';
    form.appendChild(trap);

    const currentPage = form.querySelector<HTMLInputElement>('#current-page, input[data-name="Current Page"]');
    if (currentPage) {
      currentPage.name ||= 'Current-Page';
      currentPage.value = window.location.href;
    }

    // Cloudflare Turnstile (as used by Webflow forms) when a site key is configured
    if (TURNSTILE_SITE_KEY) {
      const widget = document.createElement('div');
      widget.className = 'cf-turnstile';
      widget.dataset.sitekey = TURNSTILE_SITE_KEY;
      widget.dataset.size = 'flexible';
      submit?.insertAdjacentElement('afterend', widget);
      loadTurnstile();
    }

    const email = form.querySelector<HTMLInputElement>('input[type="email"]');
    const workEmailOk = email && key.startsWith('demo') ? attachWorkEmailCheck(email) : () => true;

    const setBusy = (busy: boolean) => {
      if (!submit) return;
      submit.disabled = busy;
      const label = busy ? submit.getAttribute('data-wait') || 'Please wait...' : submitLabel;
      if (submit instanceof HTMLInputElement) submit.value = label;
      else submit.textContent = label;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!workEmailOk()) return;
      if (!form.reportValidity()) return;
      if (fail) fail.style.display = 'none';
      setBusy(true);

      const fields: Record<string, string> = {};
      new FormData(form).forEach((v, k) => {
        if (typeof v === 'string') fields[k] = fields[k] ? `${fields[k]}; ${v}` : v;
      });

      try {
        const res = await fetch('/api/forms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            form: key,
            fields,
            context: { pageUri: location.href, pageName: document.title, hutk: cookie('hubspotutk') || undefined },
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        form.style.display = 'none';
        if (done) done.style.display = 'block';
        // from: the page whose "Book a demo" led here (/contact?from=…, new design), for GA via GTM
        const from = new URLSearchParams(location.search).get('from') || undefined;
        (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: 'form_submission', form_name: key, from });
      } catch (err) {
        console.error('Form submission failed', err);
        if (fail) fail.style.display = 'block';
        setBusy(false);
      }
    });
  });
}
