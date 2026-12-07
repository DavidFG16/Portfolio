/* ===========================
   CORE — smooth scroll, navigation, i18n, contact form, CV
   (terminal-specific effects live in terminal.js)
   =========================== */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===========================
   SMOOTH SCROLL (Lenis driven by the GSAP ticker)
   =========================== */
let lenis = null;

function getNavOffset() {
  const nav = document.getElementById('navbar');
  return -((nav ? nav.offsetHeight : 56) + 16);
}

// Scrolls to a selector / element (or the top of the page for '#hero' / 0).
function scrollToTarget(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  const toTop = target === 0 || (el && el.id === 'hero');
  if (!toTop && !el) return;

  // Numeric target: Lenis also applies CSS scroll-padding to element targets,
  // so passing a number keeps the offset exact across Lenis versions.
  const y = toTop ? 0 : Math.max(0, el.getBoundingClientRect().top + window.scrollY + getNavOffset());
  if (lenis) {
    lenis.scrollTo(y, { duration: 1.2, immediate: prefersReducedMotion });
  } else {
    window.scrollTo({ top: y, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }
}

function initSmoothScroll() {
  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // exponential ease-out
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: !prefersReducedMotion,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });
    window.lenis = lenis; // used by tooling (screenshots) and terminal.js

    if (window.gsap && window.ScrollTrigger) {
      // One clock for everything: Lenis is advanced by GSAP's ticker.
      gsap.registerPlugin(ScrollTrigger);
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

  // Delegated anchor handling (nav, mobile menu, hero buttons, skip link…)
  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target);
    // Move keyboard context to the section without jumping.
    if (target.id !== 'hero') {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });
}

/* ===========================
   NAVBAR STATE, SCROLL PROGRESS, BACK TO TOP
   =========================== */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const progress = document.getElementById('scroll-progress');
  const backToTop = document.getElementById('back-to-top');
  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    navbar.classList.toggle('scrolled', y > 50);
    if (backToTop) backToTop.classList.toggle('visible', y > 400);
    if (progress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, y / docHeight) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }
    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
}

function initBackToTop() {
  const btn = document.getElementById('back-to-top');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.5, immediate: prefersReducedMotion });
    } else {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
    const logo = document.querySelector('.nav-logo');
    if (logo) logo.focus({ preventScroll: true });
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
  mobileMenu.inert = !open;
  if (!open) mobileMenu.setAttribute('inert', '');
  else mobileMenu.removeAttribute('inert');
  document.body.style.overflow = open ? 'hidden' : '';
  if (lenis) {
    if (open) lenis.stop();
    else lenis.start();
  }
  if (open) {
    const first = mobileMenu.querySelector('a');
    if (first) first.focus({ preventScroll: true });
  }
}
window.toggleMobileMenu = toggleMobileMenu;

function initMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  if (!hamburger || !mobileMenu) return;

  hamburger.addEventListener('click', () => toggleMobileMenu());
  // Close first (restarts Lenis) so the delegated anchor handler can scroll.
  mobileMenu.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', () => toggleMobileMenu(false))
  );
  window.addEventListener('resize', () => {
    if (window.innerWidth > 960 && mobileMenu.classList.contains('active')) toggleMobileMenu(false);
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
      const tNow = translations[typeof currentLang !== 'undefined' ? currentLang : lang] || t;
      submitBtn.textContent = tNow.contactBtn || 'Send Message';
      submitBtn.disabled = false;
    });
  });
}

/* ===========================
   OPEN CV (language-aware)
   =========================== */
function getSavedLang() {
  try {
    return localStorage.getItem('portfolio-lang') || (typeof currentLang !== 'undefined' ? currentLang : 'en');
  } catch (err) {
    return typeof currentLang !== 'undefined' ? currentLang : 'en';
  }
}

function getCvFileName(lang) {
  return lang === 'es' ? 'CV-Español.pdf' : 'CV-English.pdf';
}

// Opens the CV that matches the current language; returns the file name.
function openCV() {
  const fileName = getCvFileName(getSavedLang());
  window.open(`./assets/${fileName}`, '_blank', 'noopener,noreferrer');
  return fileName;
}
window.openCV = openCV;

function initDownloadCV() {
  const btn = document.getElementById('cv-download-btn');
  if (!btn) return;

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    openCV();
  });
}

/* ===========================
   INTERNATIONALIZATION (i18n)
   =========================== */
let currentLang = 'en';

function setLanguage(lang) {
  const t = translations[lang];
  if (!t) return;
  currentLang = lang;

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

  // Tooltips and accessible names
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (t[key]) el.title = t[key];
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria-label');
    if (t[key]) el.setAttribute('aria-label', t[key]);
  });

  // Update label (legacy hook, if present)
  const label = document.getElementById('lang-label');
  if (label) {
    label.textContent = lang.toUpperCase();
  }

  // Keep the CV link pointing at the right PDF (middle-click / no-JS)
  const cvBtn = document.getElementById('cv-download-btn');
  if (cvBtn) cvBtn.setAttribute('href', `./assets/${getCvFileName(lang)}`);

  // Persist
  try {
    localStorage.setItem('portfolio-lang', lang);
  } catch (err) {
    /* storage unavailable (private mode) — language still applied */
  }

  // Short CRT flicker on switch
  document.body.classList.add('lang-transitioning');
  setTimeout(() => {
    document.body.classList.remove('lang-transitioning');
  }, 400);

  // Let terminal.js re-render generated text (boot line, shell log…)
  document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
}

function toggleLanguage() {
  const newLang = currentLang === 'en' ? 'es' : 'en';
  setLanguage(newLang);
}
window.toggleLanguage = toggleLanguage;

function initI18n() {
  const toggle = document.getElementById('lang-toggle');
  if (toggle) toggle.addEventListener('click', toggleLanguage);
  let savedLang = 'en';
  try {
    savedLang = localStorage.getItem('portfolio-lang') || 'en';
  } catch (err) {
    savedLang = 'en';
  }
  setLanguage(savedLang);
}

/* ===========================
   ACTIVE NAV LINK TRACKING
   =========================== */
function initActiveNav() {
  const sections = document.querySelectorAll('main section[id]');
  const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            const isActive = link.getAttribute('href') === `#${id}`;
            link.classList.toggle('active', isActive);
            if (isActive) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
          });
        }
      });
    },
    // A section is "active" while it crosses the middle of the viewport.
    { rootMargin: '-50% 0px -50% 0px', threshold: 0 }
  );

  sections.forEach((section) => observer.observe(section));
}

/* ===========================
   CERTIFICATION STATUS (valid / expired from data-expires)
   Runs before initI18n so the right translation key is applied.
   =========================== */
function initCertStatus() {
  const today = new Date();
  document.querySelectorAll('.cert-card[data-expires]').forEach((card) => {
    const expires = new Date(`${card.dataset.expires}T23:59:59`);
    if (Number.isNaN(expires.getTime()) || expires >= today) return;
    card.classList.add('is-expired');
    const label = card.querySelector('.cert-status-text');
    if (label) label.setAttribute('data-i18n', 'certStatusExpired');
  });
}

/* ===========================
   PAUSE CSS LOOPS WHEN THE TAB IS HIDDEN
   =========================== */
function initVisibility() {
  const sync = () => document.documentElement.classList.toggle('tab-hidden', document.hidden);
  document.addEventListener('visibilitychange', sync);
  sync();
}

/* ===========================
   INITIALIZATION
   =========================== */
document.addEventListener('DOMContentLoaded', () => {
  initSmoothScroll();
  initNavbar();
  initMobileMenu();
  initActiveNav();
  initBackToTop();
  initContactForm();
  initDownloadCV();
  initVisibility();
  initCertStatus();
  initI18n();
});
