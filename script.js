/* =========================================================
   DAVID GAMBOA — PORTFOLIO SCRIPT
   Bento + Aurora redesign
   GSAP 3.13 (ScrollTrigger + SplitText) + Lenis smooth scroll
   ========================================================= */

const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
const HORIZONTAL_QUERY = '(min-width: 1024px) and (min-height: 700px) and (hover: hover) and (pointer: fine)';

const hasGSAP = typeof window.gsap !== 'undefined';
const hasScrollTrigger = hasGSAP && typeof window.ScrollTrigger !== 'undefined';
const hasSplitText = hasGSAP && typeof window.SplitText !== 'undefined';
const motionOK = () => hasGSAP && hasScrollTrigger && !mqReduce.matches;

if (hasGSAP) {
  const plugins = [];
  if (hasScrollTrigger) plugins.push(ScrollTrigger);
  if (hasSplitText) plugins.push(SplitText);
  if (plugins.length) gsap.registerPlugin(...plugins);
}

// If the animation libraries are unavailable, never keep the hero hidden.
if (!motionOK()) {
  document.documentElement.classList.remove('motion');
}

/* ===========================
   SMOOTH SCROLL (Lenis, driven by the GSAP ticker)
   =========================== */
let lenis = null;

function initSmoothScroll() {
  if (typeof Lenis === 'undefined' || mqReduce.matches) return;

  lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 2,
  });
  window.lenis = lenis;

  if (hasScrollTrigger) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
}

/* ===========================
   ANCHOR NAVIGATION (pin-aware)
   =========================== */
function getAnchorY(target) {
  if (target.id === 'hero' || target.id === 'main') return 0;
  // A pinned section lives inside a .pin-spacer: land on the spacer top (= pin start).
  const parent = target.parentElement;
  const ref = parent && parent.classList.contains('pin-spacer') ? parent : target;
  return Math.max(0, Math.round(ref.getBoundingClientRect().top + window.scrollY));
}

function scrollToTarget(target, immediate = false) {
  const y = getAnchorY(target);
  if (lenis) {
    lenis.scrollTo(y, { duration: 1.4, immediate, force: true });
  } else {
    window.scrollTo({ top: y, behavior: immediate || mqReduce.matches ? 'auto' : 'smooth' });
  }
}

function initAnchors() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;

    e.preventDefault();
    scrollToTarget(target);

    // Move focus for keyboard and screen-reader users without jumping.
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, '', href);
  });
}

/* ===========================
   NAVBAR STATE + SCROLL PROGRESS + BACK TO TOP
   =========================== */
function initScrollUI() {
  const navbar = document.getElementById('navbar');
  const progress = document.getElementById('scroll-progress');
  const backBtn = document.getElementById('back-to-top');
  let ticking = false;

  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (navbar) navbar.classList.toggle('scrolled', y > 50);
    if (progress) progress.style.transform = `scaleX(${p})`;
    if (backBtn) {
      backBtn.classList.toggle('visible', y > 400);
      backBtn.style.setProperty('--progress', p.toFixed(4));
    }
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

function initBackToTop() {
  const btn = document.getElementById('back-to-top');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.5, force: true });
    } else {
      window.scrollTo({ top: 0, behavior: mqReduce.matches ? 'auto' : 'smooth' });
    }
  });
}

/* ===========================
   MOBILE MENU
   =========================== */
function toggleMobileMenu(force) {
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  if (!hamburger || !mobileMenu) return;

  const open = typeof force === 'boolean' ? force : !mobileMenu.classList.contains('active');
  hamburger.classList.toggle('active', open);
  mobileMenu.classList.toggle('active', open);
  hamburger.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';

  const main = document.getElementById('main');
  const footer = document.querySelector('.site-footer');
  if (main) main.inert = open;
  if (footer) footer.inert = open;

  if (lenis) {
    if (open) lenis.stop();
    else lenis.start();
  }
}

function initMobileMenu() {
  const mobileMenu = document.getElementById('mobile-menu');
  const hamburger = document.getElementById('hamburger');
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu && mobileMenu.classList.contains('active')) {
      toggleMobileMenu(false);
      if (hamburger) hamburger.focus();
    }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => {
    if (e.matches && mobileMenu && mobileMenu.classList.contains('active')) toggleMobileMenu(false);
  });
}

/* ===========================
   CONTACT FORM (EmailJS)
   =========================== */
// Initialize EmailJS
try {
  emailjs.init("jAlwthIYGnaClOnlH");
} catch (error) {
  console.warn("EmailJS could not be initialized. Ensure the SDK is loaded.");
}

function initContactForm() {
  const form = document.getElementById('contact-form');
  const toast = document.getElementById('form-toast');
  const submitBtn = document.querySelector('.form-submit-btn');

  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const message = document.getElementById('message').value.trim();

    if (!name || !email || !message) return;

    // Get translations for current language
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'en';
    const t = translations[lang];

    // Loading State
    submitBtn.textContent = t.contactBtnSending || 'Sending...';
    submitBtn.disabled = true;
    toast.classList.remove('show', 'error');

    console.log("Contact form submitted:", {
      name: name,
      email: email,
      message: message
    });
    console.log("Sending email via EmailJS...");

    // Send email via EmailJS
    emailjs.send("service_nd89ssm", "template_fjfpxsy", {
      name: name,
      email: email,
      message: message
    }).then(function(response) {
      console.log("Email successfully sent via EmailJS");
      console.log("Response:", response);

      // Success Feedback
      toast.textContent = t.contactToastSuccess || "✓ Message sent successfully!";
      toast.classList.add('show');
      form.reset();

      setTimeout(() => {
        toast.classList.remove('show');
      }, 4000);
    }).catch(function(error) {
      console.error("Email sending failed");
      console.error("Error details:", error);

      // Error Feedback
      toast.textContent = t.contactToastError || "✕ Something went wrong. Please try again.";
      toast.classList.add('error');
      toast.classList.add('show');

      setTimeout(() => {
        toast.classList.remove('show');
        toast.classList.remove('error');
      }, 4000);
    }).finally(function() {
      // Restore Button State
      submitBtn.textContent = t.contactBtn || 'Send Message';
      submitBtn.disabled = false;
    });
  });
}

/* ===========================
   OPEN CV (language aware)
   =========================== */
function getCvFileName(lang) {
  return lang === 'es' ? 'CV-Español.pdf' : 'CV-English.pdf';
}

function updateCvLinks(lang) {
  document.querySelectorAll('.js-open-cv').forEach((link) => {
    link.setAttribute('href', `./assets/${getCvFileName(lang)}`);
  });
}

function initDownloadCV() {
  document.querySelectorAll('#cv-download-btn, .js-open-cv').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const lang = localStorage.getItem('portfolio-lang') || 'en';
      const fileName = getCvFileName(lang);

      window.open(`./assets/${fileName}`, '_blank', 'noopener,noreferrer');
    });
  });
}

/* ===========================
   INTERNATIONALIZATION (i18n)
   =========================== */
let currentLang = 'en';
const i18nHooks = { before: [], after: [] };

function setLanguage(lang) {
  const t = translations[lang];
  if (!t) return;
  currentLang = lang;

  // Let split-text animations restore their original markup first.
  i18nHooks.before.forEach((fn) => fn(lang));

  // Update html lang attribute
  document.documentElement.lang = lang;

  // Update all data-i18n text elements
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (t[key]) {
      el.textContent = t[key];
    }
  });

  // Update all data-i18n-html elements (HTML content like spans inside)
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (t[key]) {
      el.innerHTML = t[key];
    }
  });

  // Update all data-i18n-placeholder elements
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (t[key]) {
      el.placeholder = t[key];
    }
  });

  // Update title / aria-label attributes
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (t[key]) el.setAttribute('title', t[key]);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria-label');
    if (t[key]) el.setAttribute('aria-label', t[key]);
  });

  // Update label
  const label = document.getElementById('lang-label');
  if (label) {
    label.textContent = lang.toUpperCase();
  }

  // Persist
  localStorage.setItem('portfolio-lang', lang);
  updateCvLinks(lang);

  i18nHooks.after.forEach((fn) => fn(lang));

  // Add transition class for smooth text change
  document.body.classList.add('lang-transitioning');
  setTimeout(() => {
    document.body.classList.remove('lang-transitioning');
  }, 400);
}

function toggleLanguage() {
  const newLang = currentLang === 'en' ? 'es' : 'en';
  setLanguage(newLang);
}

function initI18n() {
  const savedLang = localStorage.getItem('portfolio-lang') || 'en';
  setLanguage(savedLang);
}

/* ===========================
   ACTIVE NAV LINK + SLIDING INDICATOR
   =========================== */
let moveNavIndicator = () => {};

function initNavIndicator() {
  const list = document.getElementById('nav-links-desktop');
  if (!list) return;
  const indicator = list.querySelector('.nav-indicator');
  if (!indicator) return;
  let hovered = null;
  const animate = hasGSAP && !mqReduce.matches;

  const moveTo = (el) => {
    if (!el || list.offsetParent === null) {
      if (animate) gsap.to(indicator, { opacity: 0, duration: 0.3, overwrite: 'auto' });
      else indicator.style.opacity = '0';
      return;
    }
    const lr = list.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const x = r.left - lr.left;
    if (animate) {
      gsap.to(indicator, { x, width: r.width, opacity: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
    } else {
      indicator.style.transform = `translateX(${x}px)`;
      indicator.style.width = `${r.width}px`;
      indicator.style.opacity = '1';
    }
  };

  moveNavIndicator = () => moveTo(hovered || list.querySelector('a.active'));

  list.querySelectorAll('a').forEach((a) => {
    a.addEventListener('mouseenter', () => { hovered = a; moveNavIndicator(); });
    a.addEventListener('focus', () => { hovered = a; moveNavIndicator(); });
    a.addEventListener('blur', () => { hovered = null; moveNavIndicator(); });
  });
  list.addEventListener('mouseleave', () => { hovered = null; moveNavIndicator(); });
  window.addEventListener('resize', () => moveNavIndicator());
  i18nHooks.after.push(() => requestAnimationFrame(() => moveNavIndicator()));
}

function initActiveNav() {
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"], .mobile-menu-links a[href^="#"]');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('id');
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
        moveNavIndicator();
      });
    },
    { threshold: 0, rootMargin: '-45% 0px -54% 0px' }
  );

  sections.forEach((section) => observer.observe(section));
}

/* ===========================
   DERIVED COUNTS (from real content only)
   =========================== */
function initCounts() {
  const counts = {
    projects: document.querySelectorAll('#projects .project-card').length,
    experience: document.querySelectorAll('#experience .timeline-item').length,
    skills: document.querySelectorAll('#skills .skill-icon-item').length,
  };

  document.querySelectorAll('[data-count]').forEach((el) => {
    const n = counts[el.getAttribute('data-count')];
    if (typeof n === 'number') el.textContent = String(n);
  });

  document.querySelectorAll('[data-count-items]').forEach((el) => {
    const category = el.closest('.skill-category');
    if (category) el.textContent = String(category.querySelectorAll('.skill-icon-item').length);
  });

  const total = document.getElementById('proj-total');
  if (total) total.textContent = String(counts.projects).padStart(2, '0');
}

/* ===========================
   TECH STACK MARQUEE (cloned from the Skills section)
   =========================== */
function initMarquee() {
  const rows = document.querySelectorAll('[data-marquee-row]');
  if (!rows.length) return;
  const items = Array.from(document.querySelectorAll('#skills .skill-icon-item'));
  const half = Math.ceil(items.length / 2);
  const groups = [items.slice(0, half), items.slice(half)];

  const makeItem = (src) => {
    const el = document.createElement('span');
    el.className = 'marquee-item';
    const icon = src.querySelector('i, img, svg');
    if (icon) {
      const clone = icon.cloneNode(true);
      if (clone.tagName === 'IMG') {
        clone.removeAttribute('loading');
        clone.alt = '';
      }
      el.appendChild(clone);
    }
    const name = document.createElement('span');
    name.textContent = src.getAttribute('data-tooltip') || src.textContent.trim();
    el.appendChild(name);
    return el;
  };

  rows.forEach((row, i) => {
    const group = groups[i] || [];
    // Two identical strips → seamless loop with translateX(-100%).
    for (let copy = 0; copy < 2; copy++) {
      const strip = document.createElement('div');
      strip.className = copy ? 'marquee-inner is-dup' : 'marquee-inner';
      group.forEach((src) => strip.appendChild(makeItem(src)));
      row.appendChild(strip);
    }
  });

  // Constant speed regardless of strip width.
  requestAnimationFrame(() => {
    rows.forEach((row, i) => {
      const strip = row.querySelector('.marquee-inner');
      if (!strip) return;
      const seconds = Math.max(20, strip.scrollWidth / (i ? 34 : 40));
      row.style.setProperty('--marquee-duration', `${seconds.toFixed(1)}s`);
    });
  });

  // Pause when off-screen.
  const marquee = document.querySelector('.marquee');
  if (marquee && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((entry) => marquee.classList.toggle('is-paused', !entry.isIntersecting));
    }).observe(marquee);
  }
}

/* ===========================
   LIVE CLOCK (Colombia, America/Bogota)
   =========================== */
function initClock() {
  const timeEl = document.getElementById('clock-time');
  const secEl = document.getElementById('clock-sec');
  const dateEl = document.getElementById('clock-date');
  if (!timeEl) return;

  const TZ = 'America/Bogota';
  let timeFmt = null;
  let dateFmt = null;
  let dateLocale = null;
  let timer = null;

  try {
    timeFmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    });
  } catch (err) {
    return; // Time zone support missing: leave placeholders.
  }

  const render = () => {
    const now = new Date();
    const parts = timeFmt.formatToParts(now);
    const get = (type) => (parts.find((p) => p.type === type) || {}).value || '00';
    timeEl.textContent = `${get('hour')}:${get('minute')}`;
    if (secEl) secEl.textContent = get('second');

    if (dateEl) {
      const locale = currentLang === 'es' ? 'es-CO' : 'en-US';
      if (locale !== dateLocale) {
        dateFmt = new Intl.DateTimeFormat(locale, { timeZone: TZ, weekday: 'long', month: 'long', day: 'numeric' });
        dateLocale = locale;
      }
      const text = dateFmt.format(now);
      dateEl.textContent = text.charAt(0).toUpperCase() + text.slice(1);
    }
  };

  const start = () => {
    if (timer) return;
    render();
    timer = setInterval(render, 1000);
  };
  const stop = () => {
    clearInterval(timer);
    timer = null;
  };

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  i18nHooks.after.push(render);
  start();
}

/* ===========================
   PAUSE CSS LOOPS WHEN TAB IS HIDDEN
   =========================== */
function initVisibility() {
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('is-hidden', document.hidden);
  });
}

/* ===========================
   SPLIT TEXT REVEALS (language-safe)
   =========================== */
const splitRegistry = new Map(); // element -> { split, tween, trigger, reanimate }
const pendingResplit = [];

function createSplit(el) {
  return SplitText.create(el, {
    type: 'words,chars',
    mask: 'words',
    wordsClass: 'sword',
    charsClass: 'schar',
  });
}

function finishSplit(el) {
  const entry = splitRegistry.get(el);
  if (!entry) return;
  if (entry.trigger) entry.trigger.kill();
  entry.split.revert();
  el.classList.remove('is-split');
  el.querySelectorAll('.is-split').forEach((n) => n.classList.remove('is-split'));
  splitRegistry.delete(el);
}

function createTitleReveal(el) {
  if (!hasSplitText || splitRegistry.has(el)) return;
  const split = createSplit(el);
  el.classList.add('is-split');
  const tween = gsap.from(split.chars, {
    yPercent: 115,
    duration: 1.05,
    ease: 'expo.out',
    stagger: 0.03,
    paused: true,
    onComplete: () => finishSplit(el),
  });
  const trigger = ScrollTrigger.create({
    trigger: el,
    start: 'top 88%',
    once: true,
    onEnter: () => tween.play(),
  });
  splitRegistry.set(el, { split, tween, trigger, reanimate: true });
}

// Before text changes: restore original markup so the new text is not lost.
i18nHooks.before.push(() => {
  splitRegistry.forEach((entry, el) => {
    entry.tween.kill();
    if (entry.trigger) entry.trigger.kill();
    entry.split.revert();
    el.classList.remove('is-split');
    el.querySelectorAll('.is-split').forEach((n) => n.classList.remove('is-split'));
    gsap.set(el, { autoAlpha: 1 });
    if (entry.reanimate) pendingResplit.push(el);
  });
  splitRegistry.clear();
});

// After text changes: re-split elements that had not been revealed yet.
i18nHooks.after.push(() => {
  pendingResplit.splice(0).forEach((el) => createTitleReveal(el));
  if (hasScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
});

// Gradient across split characters of the hero highlight word.
function paintHighlightChars(title) {
  const hl = title.querySelector('.highlight');
  if (!hl) return;
  hl.classList.add('is-split');
  const hr = hl.getBoundingClientRect();
  hl.querySelectorAll('.schar').forEach((c) => {
    const r = c.getBoundingClientRect();
    c.style.backgroundSize = `${hr.width}px ${hr.height}px`;
    c.style.backgroundPosition = `${hr.left - r.left}px ${hr.top - r.top}px`;
  });
}

/* ===========================
   HERO INTRO
   =========================== */
function playHeroIntro() {
  const hero = document.getElementById('hero');
  if (!hero) return;
  const title = hero.querySelector('.hero-title');
  const badge = hero.querySelector('.hero-badge');
  const fades = Array.from(hero.querySelectorAll('[data-hero]')).filter((el) => el !== badge);
  const visual = hero.querySelector('[data-hero-visual]');
  const card = hero.querySelector('[data-hero-card]');
  const glow = hero.querySelector('.hero-visual-glow');
  const chips = hero.querySelectorAll('.hero-chip');
  const header = document.querySelector('.site-header');

  window.__motionReady = true;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

  tl.fromTo(header, { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: 1.1, clearProps: 'transform' }, 0);
  tl.fromTo(badge, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1 }, 0.05);

  if (hasSplitText) {
    const split = createSplit(title);
    paintHighlightChars(title);
    title.classList.add('is-split');
    gsap.set(title, { autoAlpha: 1 });
    const charTween = gsap.from(split.chars, { yPercent: 118, duration: 1.25, stagger: 0.032, ease: 'expo.out' });
    splitRegistry.set(title, { split, tween: charTween, trigger: null, reanimate: false });
    tl.add(charTween, 0.12);
  } else {
    tl.fromTo(title, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1.1 }, 0.12);
  }

  tl.fromTo(fades, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.1 }, 0.55)
    .set(visual, { autoAlpha: 1 }, 0.25)
    .fromTo(glow, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 2 }, 0.25)
    .fromTo(card, { autoAlpha: 0, scale: 0.88, y: 40 }, { autoAlpha: 1, scale: 1, y: 0, duration: 1.6 }, 0.3)
    .fromTo(chips, { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 1, stagger: 0.09, ease: 'back.out(1.8)' }, 0.85);

  tl.eventCallback('onComplete', () => {
    finishSplit(title);
    gsap.set(glow, { clearProps: 'transform,opacity,visibility' });
  });

  // Gentle scroll parallax as the hero leaves the viewport.
  gsap.to(hero.querySelector('.hero-copy'), {
    yPercent: -12,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to(visual, {
    yPercent: 10,
    ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });
}

/* ===========================
   PROJECTS: pinned horizontal gallery (desktop) / stacked (mobile)
   =========================== */
function initProjects(mm) {
  const section = document.getElementById('projects');
  if (!section) return;
  const track = section.querySelector('.projects-track');
  const cards = Array.from(section.querySelectorAll('.project-card'));
  const current = document.getElementById('proj-current');
  const bar = section.querySelector('.projects-progress-bar');

  mm.add({ horizontal: HORIZONTAL_QUERY, any: 'all' }, (ctx) => {
    if (ctx.conditions.horizontal) {
      section.classList.add('is-horizontal');
      const viewport = section.querySelector('.projects-viewport');
      const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: 1,
          onUpdate: (self) => {
            if (bar) bar.style.transform = `scaleX(${self.progress})`;
            if (current) {
              const idx = Math.min(cards.length - 1, Math.round(self.progress * (cards.length - 1)));
              current.textContent = String(idx + 1).padStart(2, '0');
            }
          },
        },
      });

      // Cards glide in as the section arrives, then their flow diagrams pop.
      const nodes = section.querySelectorAll('.flow-node');
      gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 70%', once: true } })
        .from(cards, { x: 160, autoAlpha: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12 })
        .from(nodes, { autoAlpha: 0, y: 14, duration: 0.7, ease: 'back.out(1.7)', stagger: 0.04 }, 0.35);

      // Subtle depth: diagrams drift against the horizontal motion.
      cards.forEach((card) => {
        const flow = card.querySelector('.flow');
        if (!flow) return;
        gsap.fromTo(flow, { xPercent: 8 }, {
          xPercent: -8,
          ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
        });
      });

      return () => {
        section.classList.remove('is-horizontal');
        if (bar) bar.style.transform = '';
        if (current) current.textContent = '01';
      };
    }

    // Stacked layout: simple staggered fade-up.
    gsap.set(cards, { autoAlpha: 0, y: 48 });
    ScrollTrigger.batch(cards, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.1, overwrite: true }),
    });
    return undefined;
  });
}

/* ===========================
   SCROLL REVEALS
   =========================== */
function initReveals(mm) {
  // Generic fade-up elements
  const reveals = gsap.utils.toArray('[data-reveal]');
  if (reveals.length) {
    gsap.set(reveals, { autoAlpha: 0, y: 28 });
    ScrollTrigger.batch(reveals, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
    });
  }

  // Bento tiles
  document.querySelectorAll('[data-tiles]').forEach((grid) => {
    const tiles = Array.from(grid.children);
    gsap.set(tiles, { autoAlpha: 0, y: 44, scale: 0.97 });
    ScrollTrigger.batch(tiles, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, scale: 1, duration: 1.1, ease: 'expo.out', stagger: 0.07, overwrite: true }),
    });
  });

  // Count-up for the derived stats
  document.querySelectorAll('.stats [data-count]').forEach((el) => {
    const end = parseInt(el.textContent, 10) || 0;
    const counter = { v: 0 };
    el.textContent = '0';
    gsap.to(counter, {
      v: end,
      duration: 1.6,
      ease: 'power2.out',
      onUpdate: () => { el.textContent = String(Math.round(counter.v)); },
      scrollTrigger: { trigger: el, start: 'top bottom', once: true },
    });
  });

  // Experience timeline: scrubbed line, sliding cards, active dots
  const timeline = document.querySelector('.timeline');
  const progress = document.querySelector('.timeline-progress');
  const indexItems = document.querySelectorAll('.exp-index li');
  const setIndex = (i) => indexItems.forEach((li, j) => li.classList.toggle('is-active', j === i));

  if (timeline && progress) {
    gsap.fromTo(progress, { scaleY: 0 }, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: { trigger: timeline, start: 'top 70%', end: 'bottom 65%', scrub: 0.6 },
    });
  }

  const wideTimeline = window.matchMedia('(min-width: 961px)').matches;
  document.querySelectorAll('.timeline-item').forEach((item, i) => {
    const card = item.querySelector('.timeline-card');
    gsap.from(card, {
      autoAlpha: 0,
      x: wideTimeline ? 70 : 0,
      y: wideTimeline ? 0 : 40,
      duration: 1.1,
      ease: 'expo.out',
      scrollTrigger: { trigger: item, start: 'top 88%', once: true },
    });
    ScrollTrigger.create({
      trigger: item,
      start: 'top 68%',
      onEnter: () => { item.classList.add('is-active'); setIndex(i); },
      onEnterBack: () => setIndex(i),
      onLeaveBack: () => { item.classList.remove('is-active'); setIndex(Math.max(0, i - 1)); },
    });
  });

  // Skill icons pop in per category
  document.querySelectorAll('.skill-category').forEach((cat) => {
    const icons = cat.querySelectorAll('.skill-icon-item');
    gsap.from(icons, {
      autoAlpha: 0,
      y: 18,
      scale: 0.9,
      duration: 0.7,
      ease: 'back.out(1.6)',
      stagger: 0.035,
      clearProps: 'all',
      scrollTrigger: { trigger: cat, start: 'top 85%', once: true },
    });
  });

  // Behind the scenes: pipeline fill + steps lighting up
  const pipeline = document.querySelector('.tile--pipeline');
  const fill = document.querySelector('.pipeline-line-fill');
  const steps = Array.from(document.querySelectorAll('.pipeline-step'));
  if (pipeline && fill) {
    mm.add({ vertical: '(max-width: 640px)', horizontal: '(min-width: 641px)' }, (ctx) => {
      const axis = ctx.conditions.vertical ? 'scaleY' : 'scaleX';
      gsap.set(fill, { scaleX: 1, scaleY: 1 });
      gsap.fromTo(fill, { [axis]: 0 }, {
        [axis]: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: pipeline,
          start: 'top 75%',
          end: ctx.conditions.vertical ? 'bottom 60%' : 'center 45%',
          scrub: 0.6,
          onUpdate: (self) => {
            steps.forEach((s, i) => s.classList.toggle('is-lit', self.progress >= i / Math.max(1, steps.length - 1) - 0.04));
          },
        },
      });
    });
  }

  // Footer wordmark
  const wordmark = document.querySelector('.footer-wordmark span');
  if (wordmark) {
    gsap.from(wordmark, {
      yPercent: 60,
      autoAlpha: 0,
      duration: 1.6,
      ease: 'expo.out',
      scrollTrigger: { trigger: '.site-footer', start: 'top 95%', once: true },
    });
  }
}

/* Static end-states when motion is reduced or GSAP is unavailable */
function applyStaticStates() {
  document.querySelectorAll('.timeline-item').forEach((item) => item.classList.add('is-active'));
  document.querySelectorAll('.pipeline-step').forEach((s) => s.classList.add('is-lit'));
}

/* ===========================
   POINTER EFFECTS (fine pointers only)
   =========================== */
function initPointerFX() {
  if (!mqFine.matches || !motionOK()) return;
  document.documentElement.classList.add('has-pointer');

  const glow = document.querySelector('.cursor-glow');
  const glowX = glow ? gsap.quickTo(glow, 'x', { duration: 0.7, ease: 'power3' }) : null;
  const glowY = glow ? gsap.quickTo(glow, 'y', { duration: 0.7, ease: 'power3' }) : null;

  // Border glow that follows the pointer across visible tiles.
  const tiles = Array.from(document.querySelectorAll('.tile'));
  const visible = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => (en.isIntersecting ? visible.add(en.target) : visible.delete(en.target)));
  });
  tiles.forEach((t) => io.observe(t));

  let px = -9999;
  let py = -9999;
  let raf = 0;
  const paintTiles = () => {
    raf = 0;
    visible.forEach((tile) => {
      const r = tile.getBoundingClientRect();
      tile.style.setProperty('--mx', `${(px - r.left).toFixed(1)}px`);
      tile.style.setProperty('--my', `${(py - r.top).toFixed(1)}px`);
    });
  };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    px = e.clientX;
    py = e.clientY;
    if (glow) {
      glow.classList.add('is-on');
      glowX(px);
      glowY(py);
    }
    if (!raf) raf = requestAnimationFrame(paintTiles);
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (!raf && px > -9999) raf = requestAnimationFrame(paintTiles);
  }, { passive: true });

  document.documentElement.addEventListener('mouseleave', () => {
    if (glow) glow.classList.remove('is-on');
  });

  // Gentle 3D tilt
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    gsap.set(el, { transformPerspective: 1000 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      const max = r.width > 420 ? 3 : 6;
      ry(nx * max * 2);
      rx(-ny * max * 2);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });

  // Magnetic buttons
  document.querySelectorAll('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.28);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.36);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  // Hero: grid spotlight, photo tilt, chip parallax
  const hero = document.getElementById('hero');
  const card = hero && hero.querySelector('[data-hero-card]');
  if (hero && card) {
    const chips = Array.from(hero.querySelectorAll('.hero-chip'));
    const cardRX = gsap.quickTo(card, 'rotationX', { duration: 0.9, ease: 'power3' });
    const cardRY = gsap.quickTo(card, 'rotationY', { duration: 0.9, ease: 'power3' });
    const chipTo = chips.map((chip) => ({
      x: gsap.quickTo(chip, 'x', { duration: 1, ease: 'power3' }),
      y: gsap.quickTo(chip, 'y', { duration: 1, ease: 'power3' }),
      depth: parseFloat(chip.getAttribute('data-depth')) || 1,
    }));

    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      hero.style.setProperty('--sx', `${(e.clientX - r.left).toFixed(0)}px`);
      hero.style.setProperty('--sy', `${(e.clientY - r.top).toFixed(0)}px`);
      cardRY(nx * 16);
      cardRX(-ny * 12);
      const cr = card.getBoundingClientRect();
      card.style.setProperty('--px', `${(((e.clientX - cr.left) / cr.width) * 100).toFixed(1)}%`);
      card.style.setProperty('--py', `${(((e.clientY - cr.top) / cr.height) * 100).toFixed(1)}%`);
      chipTo.forEach((c) => {
        c.x(nx * 26 * c.depth);
        c.y(ny * 22 * c.depth);
      });
    });

    hero.addEventListener('pointerleave', () => {
      cardRX(0);
      cardRY(0);
      chipTo.forEach((c) => { c.x(0); c.y(0); });
    });
  }
}

/* ===========================
   MOTION BOOTSTRAP
   =========================== */
function initMotion() {
  const mm = gsap.matchMedia();

  // The pin is created first so later triggers account for its spacing.
  initProjects(mm);
  initReveals(mm);
  ScrollTrigger.sort();

  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  const timeout = new Promise((resolve) => setTimeout(resolve, 1200));

  Promise.race([fontsReady, timeout]).then(() => {
    playHeroIntro();
    document.querySelectorAll('[data-split]').forEach((el) => createTitleReveal(el));
    ScrollTrigger.refresh();
    moveNavIndicator();
  });
}

/* ===========================
   INITIALIZATION
   =========================== */
document.addEventListener('DOMContentLoaded', () => {
  initCounts();
  initMarquee();
  initI18n();

  initSmoothScroll();
  initScrollUI();
  initAnchors();
  initNavIndicator();
  initActiveNav();
  initBackToTop();
  initMobileMenu();
  initContactForm();
  initDownloadCV();
  initClock();
  initVisibility();

  if (motionOK()) {
    initMotion();
    initPointerFX();
  } else {
    applyStaticStates();
  }
});

// Honor a deep link (e.g. /#projects) once layout and pins are settled.
window.addEventListener('load', () => {
  const { hash } = window.location;
  if (!hash || hash.length < 2) return;
  let target = null;
  try {
    target = document.querySelector(hash);
  } catch (err) {
    target = null;
  }
  if (!target) return;
  setTimeout(() => scrollToTarget(target, true), 150);
});
