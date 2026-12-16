// Site-wide behaviour for the new design (/new/*): header, menus, scroll reveals, grid spotlight, forms.
import { initForms } from '../forms';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
// Matches the width at which the header shows its links instead of the menu button (Nav.astro).
const desktop = window.matchMedia('(min-width: 1200px)');

function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-nn]');
  if (!header) return;

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 4);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Dropdown menus (business questions, resources): hover on desktop, click/keyboard everywhere
  header.querySelectorAll<HTMLElement>('[data-nn-dd]').forEach((dd) => {
    const button = dd.querySelector<HTMLButtonElement>('button')!;
    let timer: number | undefined;
    let hoverOpenedAt = 0;
    const setOpen = (open: boolean) => {
      window.clearTimeout(timer);
      dd.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
    };
    // A mouse reaching the button opens the menu on hover, so the click that usually follows shouldn't
    // shut it again straight away.
    button.addEventListener('click', () => {
      const open = dd.classList.contains('is-open');
      if (open && Date.now() - hoverOpenedAt < 500) return;
      setOpen(!open);
    });
    dd.addEventListener('mouseenter', () => {
      if (!finePointer.matches) return;
      window.clearTimeout(timer);
      if (dd.classList.contains('is-open')) return;
      hoverOpenedAt = Date.now();
      setOpen(true);
    });
    dd.addEventListener('mouseleave', () => {
      if (finePointer.matches) timer = window.setTimeout(() => setOpen(false), 180);
    });
    dd.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.focus();
      }
    });
    dd.addEventListener('focusout', (e) => {
      if (!dd.contains(e.relatedTarget as Node)) setOpen(false);
    });
    document.addEventListener('click', (e) => !dd.contains(e.target as Node) && setOpen(false));
  });

  // Mobile menu
  const burger = header.querySelector<HTMLButtonElement>('.nn__burger');
  const sheet = header.querySelector<HTMLElement>('.nn__mobile');
  if (burger && sheet) {
    const setOpen = (open: boolean) => {
      header.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
      document.documentElement.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => setOpen(!header.classList.contains('is-open')));
    sheet.addEventListener('click', (e) => (e.target as HTMLElement).closest('a') && setOpen(false));
    document.addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));
    desktop.addEventListener('change', () => setOpen(false));
    // Coming back with the browser's back button can restore the page as it was left: menu open, page locked.
    window.addEventListener('pageshow', (e) => e.persisted && setOpen(false));
  }
}

function initReveal() {
  const els = document.querySelectorAll<HTMLElement>('[data-n-reveal]');
  if (!els.length) return;
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  els.forEach((el) => io.observe(el));
}

/** Pink spotlight on the background grid that follows the pointer (desktop, motion allowed). */
function initGridSpotlight() {
  if (!finePointer.matches || reduceMotion.matches) return;
  document.querySelectorAll<HTMLElement>('[data-n-grid]').forEach((grid) => {
    const host = grid.parentElement;
    if (!host) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    host.addEventListener('pointermove', (e) => {
      const rect = grid.getBoundingClientRect();
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        grid.style.setProperty('--mx', `${x}px`);
        grid.style.setProperty('--my', `${y}px`);
        grid.classList.add('is-lit');
      });
    });
    host.addEventListener('pointerleave', () => grid.classList.remove('is-lit'));
  });
}

/**
 * Every "Book a demo" carries data-cta (nav, menu, closing) and leads to /contact?from=<page>. Pushes a
 * cta_click event to the data layer for GTM to forward to GA, so clicks can be counted per page and per
 * placement. Contact submissions push form_submission with the same from (scripts/forms.ts).
 */
function initCtaTracking() {
  document.addEventListener('click', (e) => {
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-cta]');
    if (!link) return;
    (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({
      event: 'cta_click',
      cta_location: link.dataset.cta,
      cta_page: location.pathname,
    });
  });
}

function init() {
  initHeader();
  initReveal();
  initGridSpotlight();
  initForms();
  initCtaTracking();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
