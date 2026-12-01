// Site-wide behaviour. Replaces jQuery + webflow.js + the Webflow site-level footer code.
import { initForms } from './forms';

const MOBILE_NAV = window.matchMedia('(max-width: 991px)');

/* ---------------- Navbar (w-nav) ---------------- */
function initNav() {
  document.querySelectorAll<HTMLElement>('.w-nav').forEach((nav) => {
    const button = nav.querySelector<HTMLElement>('.w-nav-button');
    const menu = nav.querySelector<HTMLElement>('.w-nav-menu');
    if (!button || !menu) return;

    // Webflow moves the open mobile menu into an overlay container under the bar
    const overlay = document.createElement('div');
    overlay.className = 'w-nav-overlay';
    nav.appendChild(overlay);
    const home = menu.parentElement!;
    const placeholder = document.createComment('nav-menu');
    home.insertBefore(placeholder, menu);

    const setOpen = (open: boolean) => {
      button.classList.toggle('w--open', open);
      button.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-menu-open', open);
      // Classes webflow.js added to items inside the open mobile menu (Webflow's CSS depends on them)
      menu.querySelectorAll('.w-nav-link').forEach((el) => el.classList.toggle('w--nav-link-open', open));
      menu.querySelectorAll('.w-dropdown').forEach((el) => el.classList.toggle('w--nav-dropdown-open', open));
      menu.querySelectorAll('.w-dropdown-toggle').forEach((el) => el.classList.toggle('w--nav-dropdown-toggle-open', open));
      menu.querySelectorAll('.w-dropdown-list').forEach((el) => el.classList.toggle('w--nav-dropdown-list-open', open));
      if (open) {
        overlay.appendChild(menu);
        menu.setAttribute('data-nav-menu-open', '');
        overlay.style.display = 'block';
        // The overlay clips its content (overflow: hidden), so it must be given a height, as webflow.js did
        overlay.style.height = `${Math.max(document.documentElement.scrollHeight, menu.offsetHeight)}px`;
      } else {
        menu.removeAttribute('data-nav-menu-open');
        home.insertBefore(menu, placeholder.nextSibling);
        overlay.style.display = '';
        overlay.style.height = '';
      }
    };

    button.setAttribute('role', 'button');
    button.setAttribute('tabindex', '0');
    button.setAttribute('aria-label', 'Menu');
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => setOpen(!button.classList.contains('w--open')));
    button.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        button.click();
      }
    });
    document.addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));
    // Close after following a link (incl. same-page anchors)
    menu.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('a[href]')) setOpen(false);
    });
    MOBILE_NAV.addEventListener('change', () => setOpen(false));
  });

  // Solid background once the page scrolls (was the "NavbarScrollBackground" registered script)
  const bars = document.querySelectorAll<HTMLElement>('.navbar_component');
  const onScroll = () => bars.forEach((b) => b.classList.toggle('is-scrolled', window.scrollY > 8));
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------------- Dropdowns (w-dropdown) ---------------- */
function initDropdowns() {
  document.querySelectorAll<HTMLElement>('.w-dropdown').forEach((dd) => {
    const toggle = dd.querySelector<HTMLElement>('.w-dropdown-toggle');
    const list = dd.querySelector<HTMLElement>('.w-dropdown-list');
    if (!toggle || !list) return;
    const hover = dd.dataset.hover === 'true';
    const delay = Number(dd.dataset.delay || 0);
    let timer: number | undefined;

    const setOpen = (open: boolean) => {
      window.clearTimeout(timer);
      toggle.classList.toggle('w--open', open);
      list.classList.toggle('w--open', open);
      dd.classList.toggle('w--open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };

    toggle.setAttribute('role', 'button');
    toggle.setAttribute('tabindex', '0');
    toggle.setAttribute('aria-haspopup', 'menu');
    toggle.setAttribute('aria-expanded', 'false');

    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      setOpen(!list.classList.contains('w--open'));
    });
    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(!list.classList.contains('w--open'));
      }
    });
    if (hover) {
      dd.addEventListener('mouseenter', () => !MOBILE_NAV.matches && setOpen(true));
      dd.addEventListener('mouseleave', () => {
        if (MOBILE_NAV.matches) return;
        timer = window.setTimeout(() => setOpen(false), delay);
      });
    }
    document.addEventListener('click', (e) => {
      if (!dd.contains(e.target as Node)) setOpen(false);
    });
    dd.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.focus();
      }
    });
  });
}

/* ---------------- Scroll reveal (replaces Webflow IX2 "scroll into view" states) ---------------- */
function initReveal() {
  const els = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!els.length) return;
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    els.forEach((el) => el.classList.add('is-revealed'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  els.forEach((el) => io.observe(el));
}

/* ---------------- Small Webflow-era hacks kept for content compatibility ---------------- */
function initMisc() {
  // CMS fields that store raw SVG markup as text (server render handles this; kept as a fallback)
  document.querySelectorAll<HTMLElement>('.svg-code').forEach((el) => {
    const code = el.textContent?.trim() || '';
    if (!/^<svg[\s>]/i.test(code)) return;
    el.insertAdjacentHTML('afterend', code);
    el.remove();
  });
  const year = String(new Date().getFullYear());
  document.querySelectorAll('[fs-hacks-element="year"]').forEach((el) => (el.textContent = year));
}

function init() {
  initNav();
  initDropdowns();
  initReveal();
  initMisc();
  initForms();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
