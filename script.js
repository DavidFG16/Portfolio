/* ===========================
   ENVIRONMENT & HELPERS
   =========================== */
const HAS_GSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
const HAS_SPLIT = typeof window.SplitText !== 'undefined';
if (HAS_GSAP) {
  gsap.registerPlugin(ScrollTrigger);
  if (HAS_SPLIT) gsap.registerPlugin(SplitText);
}

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const prefersReducedMotion = () => reducedMotionQuery.matches;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrap01 = (f) => ((f % 1) + 1) % 1;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Layout offset of `el` relative to `ancestor` (ignores CSS transforms).
function offsetWithin(el, ancestor) {
  let x = 0;
  let y = 0;
  let node = el;
  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent;
  }
  return { x, y };
}

// Document position of a section, aware of ScrollTrigger pin spacers.
function docTop(el) {
  const base = el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
  return base.getBoundingClientRect().top + window.scrollY;
}

let currentLang = 'en';
let lenis = null;

/* ===========================
   PARTICLE SYSTEM (hero only, paused off-screen / hidden tab)
   =========================== */
class ParticleSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.mouseX = -9999;
    this.mouseY = -9999;
    this.running = false;
    this.inView = true;
    this.frame = null;
    this.loop = this.loop.bind(this);
    this.resize();
    this.init();
    this.bindEvents();
    if (prefersReducedMotion()) {
      this.draw();
    } else {
      this.start();
    }
  }

  resize() {
    const host = this.canvas.parentElement;
    this.canvas.width = host.clientWidth;
    this.canvas.height = host.clientHeight;
  }

  init() {
    const count = Math.min(70, Math.floor((this.canvas.width * this.canvas.height) / 18000));
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 1.8 + 0.4,
        opacity: Math.random() * 0.45 + 0.1,
      });
    }
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.resize();
      this.init();
      if (!this.running) this.draw();
    });
    window.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        this.inView = entries[0].isIntersecting;
        this.sync();
      }).observe(this.canvas);
    }
    document.addEventListener('visibilitychange', () => this.sync());
  }

  sync() {
    if (prefersReducedMotion()) return;
    if (this.inView && !document.hidden) this.start();
    else this.stop();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.frame = requestAnimationFrame(this.loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frame);
  }

  loop() {
    if (!this.running) return;
    this.step();
    this.draw();
    this.frame = requestAnimationFrame(this.loop);
  }

  step() {
    const { width, height } = this.canvas;
    this.particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;
      const dx = p.x - this.mouseX;
      const dy = p.y - this.mouseY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        const force = (120 - dist) / 120;
        p.x += dx * force * 0.02;
        p.y += dy * force * 0.02;
      }
    });
  }

  draw() {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.particles.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 212, 255, ${p.opacity})`;
      ctx.fill();
      for (let j = i + 1; j < this.particles.length; j++) {
        const p2 = this.particles[j];
        const dx = p.x - p2.x;
        const dy = p.y - p2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 140) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(0, 212, 255, ${0.07 * (1 - dist / 140)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    });
  }
}

/* ===========================
   NAVBAR / PROGRESS / BACK TO TOP (scroll chrome)
   =========================== */
function initScrollChrome() {
  const navbar = document.getElementById('navbar');
  const scrollProgress = document.getElementById('scroll-progress');
  const backToTop = document.getElementById('back-to-top');

  const update = () => {
    const y = window.scrollY;
    navbar.classList.toggle('scrolled', y > 50);
    if (scrollProgress) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress.style.transform = `scaleX(${docHeight > 0 ? clamp(y / docHeight, 0, 1) : 0})`;
    }
    if (backToTop) backToTop.classList.toggle('visible', y > 400);
  };
  window.addEventListener('scroll', update, { passive: true });
  update();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      if (lenis) {
        lenis.scrollTo(0, { duration: 1.6, immediate: prefersReducedMotion() });
      } else {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    });
  }
}

/* ===========================
   MOBILE MENU
   =========================== */
function toggleMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  hamburger.classList.toggle('active');
  mobileMenu.classList.toggle('active');
  const open = mobileMenu.classList.contains('active');
  hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
  document.body.style.overflow = open ? 'hidden' : '';
  if (lenis) {
    if (open) lenis.stop();
    else lenis.start();
  }
}

/* ===========================
   SMOOTH SCROLL (Lenis driven by the GSAP ticker)
   =========================== */
function initSmoothScroll() {
  if (typeof Lenis === 'undefined') return;

  lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: !prefersReducedMotion(),
    wheelMultiplier: 1,
    touchMultiplier: 2,
  });
  window.lenis = lenis;

  if (HAS_GSAP) {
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

// Anchor navigation that understands pinned sections.
function initAnchors() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (href === '#') return; // e.g. the CV button
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    LoopScene.goTo(target.id, link.dataset.anchor);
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
  OPEN CV
  =========================== */
function initDownloadCV() {
  const btn = document.getElementById('cv-download-btn');
  if (!btn) return;

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const lang = localStorage.getItem('portfolio-lang') || 'en';
    const fileName = lang === 'es' ? 'CV-Español.pdf' : 'CV-English.pdf';

    window.open(`./assets/${fileName}`, '_blank', 'noopener,noreferrer');
  });
}

/* ===========================
   INTERNATIONALIZATION (i18n)
   =========================== */
function setLanguage(lang) {
  const t = translations[lang];
  if (!t) return;

  // Let running intro animations restore split text before content is replaced
  if (typeof window.__beforeLanguageChange === 'function') window.__beforeLanguageChange();

  currentLang = lang;

  // Update html lang attribute
  document.documentElement.lang = lang;

  // Update all data-i18n text elements (HTML and SVG)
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

  // Accessible names and titles
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria');
    if (t[key]) el.setAttribute('aria-label', t[key]);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (t[key]) el.setAttribute('title', t[key]);
  });

  // Update label
  const label = document.getElementById('lang-label');
  if (label) {
    label.textContent = lang.toUpperCase();
  }

  // Persist
  localStorage.setItem('portfolio-lang', lang);

  // Add transition class for smooth text change
  document.body.classList.add('lang-transitioning');
  setTimeout(() => {
    document.body.classList.remove('lang-transitioning');
  }, 400);

  document.dispatchEvent(new CustomEvent('portfolio:languagechange', { detail: { lang } }));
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
   DEVOPS INFINITY LOOP SCENE
   =========================== */
const STAGE_FRACTIONS = [0.0625, 0.1875, 0.3125, 0.4375, 0.5625, 0.6875, 0.8125, 0.9375];
const STAGE_KEYS = ['stagePlan', 'stageCode', 'stageBuild', 'stageTest', 'stageRelease', 'stageDeploy', 'stageOperate', 'stageMonitor'];
const SECTION_STAGES = [
  ['hero', 0],
  ['about', 1],
  ['experience', 2],
  ['projects', 3],
  ['skills', 5],
  ['behind-the-scenes', 6],
  ['contact', 7],
];
const NAV_SECTIONS = ['about', 'experience', 'projects', 'skills', 'contact'];
const LOOP_NATIVE_W = 800; // path width in viewBox units
const LOOP_NATIVE_H = 354; // path height in viewBox units
const FOCUS_SPAN = 0.18; // how far (in loop fraction) a card grows before reaching the crossing

const LoopScene = (() => {
  const stage = document.getElementById('loop-stage');
  const frame = stage.querySelector('.loop-frame');
  const svg = stage.querySelector('.loop-svg');
  const sourcePath = document.getElementById('loop-path');
  const progressPath = stage.querySelector('.loop-progress');
  const cometPath = stage.querySelector('.loop-comet');
  const orb = stage.querySelector('.orb');
  const nodes = [...stage.querySelectorAll('.loop-node')];
  const labels = [...stage.querySelectorAll('.loop-label')];
  const rail = document.getElementById('stage-rail');
  const railLinks = [...rail.querySelectorAll('a')];
  const pill = document.getElementById('stage-pill');
  const pillNum = pill.querySelector('.stage-pill-num');
  const pillName = pill.querySelector('.stage-pill-name');
  const stageTags = [...document.querySelectorAll('[data-stage-tag]')];
  const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];

  const N = 720;
  let lut = null;
  const geo = { w: 1000, h: 500, k: 1, cx: 0, cy: 0, vw: 0, vh: 0 };
  let stops = [{ y: 0, f: 0 }];
  let navRanges = [];
  let active = -1;
  let peekTimer = null;
  const anchorResolvers = {};
  const refreshCallbacks = new Set();

  // Arc-length lookup table of the lemniscate (viewBox units).
  function buildLUT() {
    const measure = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    measure.setAttribute('d', sourcePath.getAttribute('d'));
    svg.querySelector('defs').appendChild(measure);
    const total = measure.getTotalLength();
    lut = new Float32Array((N + 1) * 2);
    for (let i = 0; i <= N; i++) {
      const p = measure.getPointAtLength((total * i) / N);
      lut[i * 2] = p.x;
      lut[i * 2 + 1] = p.y;
    }
    measure.remove();
  }

  function pointAt(f) {
    const t = wrap01(f) * N;
    const i = Math.min(N - 1, Math.floor(t));
    const u = t - i;
    const j = i * 2;
    return {
      x: lut[j] + (lut[j + 2] - lut[j]) * u,
      y: lut[j + 1] + (lut[j + 3] - lut[j + 1]) * u,
    };
  }

  function measureGeo() {
    geo.w = frame.offsetWidth;
    geo.h = frame.offsetHeight;
    geo.k = geo.w / 1000;
    geo.cx = frame.offsetLeft + geo.w / 2;
    geo.cy = frame.offsetTop + geo.h / 2;
    geo.vw = stage.clientWidth;
    geo.vh = stage.clientHeight;
  }

  // Point on the loop in viewport px when the loop is at rest (centered, scale 1).
  function screenPoint(f) {
    const p = pointAt(f);
    return { x: geo.cx + (p.x - 500) * geo.k, y: geo.cy + (p.y - 250) * geo.k };
  }

  /* ---------- orb + stage state ---------- */
  function renderOrb(f) {
    const p = pointAt(f);
    orb.style.transform = `translate3d(${(p.x * geo.k).toFixed(2)}px, ${(p.y * geo.k).toFixed(2)}px, 0)`;
    const head = clamp(f, 0, 1) * 1000;
    progressPath.style.strokeDashoffset = (1000 - head).toFixed(2);
    const len = Math.min(70, head);
    cometPath.style.strokeDasharray = `${len.toFixed(2)} ${(1000 - len).toFixed(2)}`;
    cometPath.style.strokeDashoffset = (-(head - len)).toFixed(2);
    orb.classList.toggle('is-ops', f >= 0.5 && f < 0.995);
    stage.classList.toggle('is-complete', f > 0.995);
  }

  function stageFromF(f) {
    let idx = 0;
    for (let i = 1; i < STAGE_FRACTIONS.length; i++) {
      if (f >= STAGE_FRACTIONS[i] - 0.004) idx = i;
    }
    return idx;
  }

  function setActive(idx) {
    if (idx === active) return;
    active = idx;
    nodes.forEach((n, i) => {
      n.classList.toggle('is-active', i === idx);
      n.classList.toggle('is-done', i < idx);
    });
    labels.forEach((l, i) => {
      l.classList.toggle('is-active', i === idx);
      l.classList.toggle('is-ops', i >= 4);
    });
    railLinks.forEach((a, i) => {
      a.classList.toggle('is-active', i === idx);
      a.classList.toggle('is-done', i < idx);
      if (i === idx) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
    });
    pillNum.textContent = String(idx + 1).padStart(2, '0');
    pillName.setAttribute('data-i18n', STAGE_KEYS[idx]);
    const dict = translations[currentLang] || translations.en;
    pillName.textContent = dict[STAGE_KEYS[idx]];
    pill.classList.toggle('is-ops', idx >= 4);
    stageTags.forEach((tag) => {
      const s = Number(tag.dataset.stageTag);
      tag.classList.toggle('is-lit', s === idx);
      tag.classList.toggle('is-dim', (idx === 3 || idx === 4) && s !== idx);
    });
    // Briefly reveal the active stage name on the rail
    rail.classList.add('is-peek');
    clearTimeout(peekTimer);
    peekTimer = setTimeout(() => rail.classList.remove('is-peek'), 1400);
  }

  /* ---------- scroll -> loop fraction ---------- */
  function computeStops() {
    const vh = window.innerHeight;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    const list = [{ y: 0, f: 0 }];
    const push = (y, f) => {
      const prev = list[list.length - 1];
      list.push({ y: clamp(Math.max(y, prev.y + 1), 0, max - 1), f });
    };
    SECTION_STAGES.slice(1).forEach(([id, s]) => {
      const el = document.getElementById(id);
      if (!el) return;
      push(docTop(el) - vh * 0.4, STAGE_FRACTIONS[s]);
      if (id === 'projects') {
        const release = anchorResolvers.projects ? anchorResolvers.projects('release-stop') : null;
        const y = release != null ? release : docTop(el) + el.offsetHeight * 0.5 - vh * 0.5;
        push(y, STAGE_FRACTIONS[4]);
      }
    });
    list.push({ y: Math.max(max, list[list.length - 1].y + 1), f: 1 });
    stops = list;

    navRanges = NAV_SECTIONS.map((id) => {
      const el = document.getElementById(id);
      const base = el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
      const top = docTop(el);
      return { id, top, bottom: top + base.offsetHeight };
    });
  }

  function fractionAt(y) {
    const s = stops;
    if (y <= s[0].y) return s[0].f;
    for (let i = 1; i < s.length; i++) {
      if (y < s[i].y) {
        const a = s[i - 1];
        const b = s[i];
        return a.f + ((b.f - a.f) * (y - a.y)) / (b.y - a.y);
      }
    }
    return s[s.length - 1].f;
  }

  function updateNav(y) {
    const probe = y + window.innerHeight * 0.4;
    let current = null;
    navRanges.forEach((r) => {
      if (probe >= r.top && probe < r.bottom) current = r.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle('active', current !== null && link.getAttribute('href') === `#${current}`);
    });
  }

  function onScroll() {
    const y = window.scrollY;
    let f = fractionAt(y);
    const idx = stageFromF(f);
    if (prefersReducedMotion()) f = STAGE_FRACTIONS[idx];
    renderOrb(f);
    setActive(idx);
    updateNav(y);
    stage.classList.toggle('is-quiet', y > window.innerHeight * 0.5);
  }

  /* ---------- anchors ---------- */
  function anchorY(id, variant) {
    if (id === 'hero') return 0;
    const resolver = anchorResolvers[id];
    if (resolver) {
      const y = resolver(variant);
      if (y != null) return y;
    }
    const el = document.getElementById(id);
    if (!el) return null;
    if (id === 'projects' && variant === 'release') {
      return docTop(el) + el.offsetHeight * 0.45;
    }
    return docTop(el);
  }

  function scrollToY(y, opts = {}) {
    if (y == null) return;
    const immediate = prefersReducedMotion() || opts.immediate;
    if (lenis) {
      const dist = Math.abs(y - window.scrollY);
      lenis.scrollTo(y, {
        duration: opts.duration || clamp(dist / 2600, 0.9, 2.2),
        immediate,
        force: true,
      });
    } else {
      window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
    }
  }

  function goTo(id, variant) {
    scrollToY(anchorY(id, variant));
  }

  /* ---------- hero: loop wraps the photo, then settles in the center ---------- */
  function heroState() {
    const photo = document.getElementById('hero-photo');
    const visual = document.getElementById('hero-visual');
    let x = 0;
    let y = 0;
    let node = photo;
    while (node) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    const cx = x + photo.offsetWidth / 2;
    const cy = y + photo.offsetHeight / 2;
    const s = Math.min(
      (visual.offsetHeight * 0.98) / (LOOP_NATIVE_H * geo.k),
      (geo.vw * 0.86) / (LOOP_NATIVE_W * geo.k),
      1.6
    );
    return { x: cx - geo.cx, y: cy - geo.cy, s };
  }

  function buildHeroScrub() {
    gsap.fromTo(
      frame,
      { x: () => heroState().x, y: () => heroState().y, scale: () => heroState().s },
      {
        x: 0,
        y: 0,
        scale: 1,
        ease: 'none',
        immediateRender: true,
        scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true },
      }
    );
    gsap.to('.hero-photo-inner', {
      scale: 0.5,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: '#hero', start: 'top top', end: '60% top', scrub: 0.8 },
    });
    gsap.fromTo('.scroll-cue', { opacity: 1 }, {
      opacity: 0,
      ease: 'none',
      immediateRender: false,
      scrollTrigger: { trigger: '#hero', start: 'top top', end: '12% top', scrub: true },
    });
  }

  /* ---------- intro: the loop draws itself, hero text reveals ---------- */
  function playIntro() {
    const root = document.documentElement;
    const heroTitle = document.querySelector('.hero-title');
    const heroName = document.querySelector('.hero-name');
    const drawLayers = stage.querySelectorAll('.loop-halo, .loop-glow, .loop-track');
    let titleSplit = null;
    let nameSplit = null;

    const revertSplits = () => {
      if (titleSplit) titleSplit.revert();
      if (nameSplit) nameSplit.revert();
      titleSplit = null;
      nameSplit = null;
      heroTitle.classList.remove('is-split');
    };

    if (HAS_SPLIT) {
      try {
        titleSplit = SplitText.create(heroTitle, { type: 'words', wordsClass: 'split-word' });
        heroTitle.classList.add('is-split');
        nameSplit = SplitText.create(heroName, { type: 'chars', charsClass: 'split-char' });
      } catch (err) {
        revertSplits();
      }
    }

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        revertSplits();
        gsap.set(drawLayers, { clearProps: 'strokeDasharray,strokeDashoffset' });
        gsap.set('.loop-labels text, .loop-flow, .loop-watermark', { clearProps: 'opacity,transform' });
        window.__beforeLanguageChange = null;
      },
    });
    window.__beforeLanguageChange = () => tl.progress(1);

    gsap.set(drawLayers, { strokeDasharray: 1000, strokeDashoffset: 1000 });
    root.classList.remove('intro-pending');

    tl.fromTo(frame, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'none' }, 0)
      .to(drawLayers, { strokeDashoffset: 0, duration: 2.1, ease: 'power2.inOut' }, 0.1)
      .from('.loop-flow, .loop-watermark', { opacity: 0, duration: 1.2, ease: 'none' }, 1.4)
      .from('.loop-labels text', { opacity: 0, y: 8, duration: 0.6, stagger: 0.07 }, 1.1)
      .from(orb, { opacity: 0, duration: 0.5, ease: 'none' }, 2.0)
      .from(orb.querySelector('.orb-core'), { scale: 0, duration: 0.6, ease: 'back.out(2)' }, 2.0);

    nodes.forEach((n, i) => {
      tl.from(n, { scale: 0, transformOrigin: '50% 50%', duration: 0.55, ease: 'back.out(2.4)' }, 0.15 + STAGE_FRACTIONS[i] * 2.0);
    });

    tl.from('#hero-photo', { scale: 0.4, opacity: 0, duration: 1.3, ease: 'expo.out' }, 0.35)
      .from('.hero-badge', { y: 18, opacity: 0, duration: 0.7 }, 0.35);

    if (nameSplit) {
      tl.from(nameSplit.chars, { opacity: 0, y: 10, duration: 0.5, stagger: 0.035 }, 0.5);
    } else {
      tl.from(heroName, { opacity: 0, y: 10, duration: 0.6 }, 0.5);
    }

    if (titleSplit) {
      tl.from(titleSplit.words, {
        yPercent: 70,
        opacity: 0,
        rotateX: -55,
        transformOrigin: '50% 100%',
        duration: 1,
        stagger: 0.09,
        ease: 'expo.out',
      }, 0.65);
    } else {
      tl.from(heroTitle, { y: 30, opacity: 0, duration: 0.9 }, 0.65);
    }

    tl.from('.hero-subtitle, .hero-support, .hero-buttons', { y: 24, opacity: 0, duration: 0.8, stagger: 0.1 }, 1.0)
      .from('.scroll-cue', { opacity: 0, duration: 0.8 }, 1.8);
  }

  /* ---------- helpers for pinned sequences ---------- */
  function pinTimeline(section, lengthVh) {
    return gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => '+=' + Math.round(window.innerHeight * lengthVh),
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
      },
    });
  }

  function labelMode(section, tl, mode) {
    ScrollTrigger.create({
      trigger: section,
      start: 'top 45%',
      end: () => tl.scrollTrigger.end + window.innerHeight * 0.5,
      onToggle: (self) => stage.classList.toggle(mode, self.isActive),
    });
  }

  function labelScroll(tl, label) {
    const st = tl.scrollTrigger;
    if (!st || tl.labels[label] == null) return null;
    return st.start + ((st.end - st.start) * tl.labels[label]) / tl.duration();
  }

  function revealHeader(section, start = 'top 85%', end = 'top 30%') {
    const header = section.querySelector('.section-header');
    if (!header) return;
    gsap.from(header.children, {
      y: 34,
      opacity: 0,
      stagger: 0.08,
      ease: 'power2.out',
      scrollTrigger: { trigger: section, start, end, scrub: 0.6 },
    });
  }

  // Focus point for a big centered card: the loop crossing when it fits,
  // otherwise the middle of the free area between the header and the chips.
  function focusPoint(stageEl, header, items, bottomReserve) {
    const headerBottom = offsetWithin(header, stageEl).y + header.offsetHeight + 18;
    const bottom = stageEl.offsetHeight - bottomReserve;
    const maxH = Math.max(...items.map((el) => el.offsetHeight));
    const lo = headerBottom + maxH / 2;
    const hi = bottom - maxH / 2;
    return { x: geo.cx, y: lo <= hi ? clamp(geo.cy, lo, hi) : (headerBottom + bottom) / 2 };
  }

  // Vertical anchor for traveling cards: on upper arcs they hang below the path,
  // on lower arcs they sit above it, so they stay inside the loop band.
  function hangPercent(p, e) {
    const v = clamp((geo.cy - p.y) / ((LOOP_NATIVE_H * geo.k) / 2), -1, 1);
    return -50 + 50 * v * (1 - e);
  }

  function bindOrbitNav(section, tl, cleanups) {
    const chips = [...section.querySelectorAll('.orbit-chip')];
    chips.forEach((chip) => {
      const handler = () => scrollToY(labelScroll(tl, 'hold' + chip.dataset.index), { duration: 1.1 });
      chip.addEventListener('click', handler);
      cleanups.push(() => chip.removeEventListener('click', handler));
    });
    return (idx) => chips.forEach((c, i) => c.classList.toggle('is-active', i === idx));
  }

  function bindFocusJump(items, tl, cleanups) {
    items.forEach((item, i) => {
      const handler = () => {
        if (!item.classList.contains('is-focus')) scrollToY(labelScroll(tl, 'hold' + i), { immediate: true });
      };
      item.addEventListener('focusin', handler);
      cleanups.push(() => item.removeEventListener('focusin', handler));
    });
  }

  /* ---------- ABOUT: cards ride the four arms of the loop into place ---------- */
  function buildAbout(cleanups) {
    const section = document.getElementById('about');
    const stageEl = section.querySelector('.stage');
    const cards = [...section.querySelectorAll('.about-icon-card')];
    const panel = section.querySelector('.about-text');
    const routes = [[0, 0.17], [0.5, 0.33], [0.5, 0.67], [1, 0.83]];
    const states = cards.map(() => ({ p: 0 }));
    let slots = [];

    const measure = () => {
      slots = cards.map((c) => {
        const o = offsetWithin(c, stageEl);
        return { x: o.x + c.offsetWidth / 2, y: o.y + c.offsetHeight / 2 };
      });
    };
    const render = (i) => {
      const p = states[i].p;
      const [f0, f1] = routes[i];
      const pt = screenPoint(lerp(f0, f1, easeOut(clamp(p / 0.8, 0, 1))));
      const w = smoothstep(0.55, 1, p);
      const slot = slots[i];
      if (!slot) return;
      gsap.set(cards[i], {
        x: (pt.x - slot.x) * (1 - w),
        y: (pt.y - slot.y) * (1 - w),
        scale: lerp(0.3, 1, smoothstep(0, 1, p)),
        opacity: clamp(p * 4, 0, 1),
      });
    };
    const renderAll = () => cards.forEach((_, i) => render(i));
    measure();

    revealHeader(section);
    gsap.from(panel, {
      y: 50,
      opacity: 0,
      scale: 0.94,
      ease: 'power2.out',
      scrollTrigger: { trigger: section, start: 'top 70%', end: 'top 10%', scrub: 0.6 },
    });

    const tl = pinTimeline(section, 0.9);
    states.forEach((s, i) => {
      tl.fromTo(s, { p: 0 }, { p: 1, duration: 1, ease: 'power1.inOut', immediateRender: false, onUpdate: () => render(i) }, i * 0.12);
    });
    tl.addLabel('settled').to({}, { duration: 0.45 });
    labelMode(section, tl, 'labels-min');

    measure();
    renderAll();
    refreshCallbacks.add(() => { measure(); renderAll(); });
    anchorResolvers.about = () => labelScroll(tl, 'settled');
  }

  /* ---------- EXPERIENCE: each role travels the loop through the crossing ---------- */
  function buildExperience(cleanups) {
    const section = document.getElementById('experience');
    const stageEl = section.querySelector('.stage');
    const header = section.querySelector('.section-header');
    const items = [...section.querySelectorAll('.timeline-item')];
    const states = items.map(() => ({ f: 0.25 }));
    const focusLevel = items.map(() => 0);
    let focus = { x: 0, y: 0 };
    let setChip = () => {};

    const measure = () => { focus = focusPoint(stageEl, header, items, 76); };
    const render = (i) => {
      const f = states[i].f;
      const fm = wrap01(f);
      const p = screenPoint(f);
      const e = easeInOut(clamp(1 - Math.abs(fm - 0.5) / FOCUS_SPAN, 0, 1));
      const fade = smoothstep(0.25, 0.31, fm) * (1 - smoothstep(0.69, 0.75, fm));
      focusLevel[i] = e;
      gsap.set(items[i], {
        x: p.x + (focus.x - geo.cx) * e,
        y: p.y + (focus.y - geo.cy) * e,
        xPercent: -50,
        yPercent: hangPercent(p, e),
        scale: 0.24 + 0.76 * e,
        opacity: fade * (0.35 + 0.65 * e),
        zIndex: Math.round(e * 3),
        pointerEvents: e > 0.9 ? 'auto' : 'none',
      });
      items[i].classList.toggle('is-focus', e > 0.9);
    };
    const renderAll = () => {
      items.forEach((_, i) => render(i));
      const best = focusLevel.indexOf(Math.max(...focusLevel));
      setChip(focusLevel[best] > 0.5 ? best : -1);
    };

    measure();
    revealHeader(section);

    const tl = pinTimeline(section, 2.4);
    const T = 1;
    const H = 1.1;
    const seg = (i, from, to, ease, at) =>
      tl.fromTo(states[i], { f: from }, { f: to, duration: T, ease, immediateRender: false, onUpdate: renderAll }, at);

    seg(0, 0.25, 0.5, 'power2.out', 0);
    tl.addLabel('hold0').to({}, { duration: H });
    tl.addLabel('swap1');
    seg(0, 0.5, 0.75, 'power1.in', 'swap1');
    seg(1, 0.25, 0.5, 'power1.out', 'swap1');
    tl.addLabel('hold1', '>').to({}, { duration: H });
    tl.addLabel('swap2');
    seg(1, 0.5, 0.75, 'power1.in', 'swap2');
    seg(2, 0.25, 0.5, 'power1.out', 'swap2');
    tl.addLabel('hold2', '>').to({}, { duration: H * 0.8 });

    setChip = bindOrbitNav(section, tl, cleanups);
    bindFocusJump(items, tl, cleanups);

    measure();
    renderAll();
    refreshCallbacks.add(() => { measure(); renderAll(); });
    anchorResolvers.experience = () => labelScroll(tl, 'hold0');
  }

  /* ---------- PROJECTS: three cards orbit the loop like a carousel ---------- */
  function buildProjects(cleanups) {
    const section = document.getElementById('projects');
    const stageEl = section.querySelector('.stage');
    const header = section.querySelector('.section-header');
    const cards = [...section.querySelectorAll('.project-card')];
    const states = cards.map(() => ({ f: 0.5, v: 0 }));
    const focusLevel = cards.map(() => 0);
    let focus = { x: 0, y: 0 };
    let setChip = () => {};

    const measure = () => { focus = focusPoint(stageEl, header, cards, 76); };
    const render = (i) => {
      const { f, v } = states[i];
      const fm = wrap01(f);
      const p = screenPoint(f);
      const e = easeInOut(clamp(1 - Math.abs(fm - 0.5) / FOCUS_SPAN, 0, 1));
      focusLevel[i] = e * v;
      gsap.set(cards[i], {
        x: p.x + (focus.x - geo.cx) * e,
        y: p.y + (focus.y - geo.cy) * e,
        xPercent: -50,
        yPercent: hangPercent(p, e),
        scale: (0.34 + 0.66 * e) * lerp(0.6, 1, v),
        opacity: v * (0.5 + 0.5 * e),
        zIndex: Math.round(e * 3),
      });
      cards[i].classList.toggle('is-focus', e > 0.9 && v > 0.9);
    };
    const renderAll = () => {
      cards.forEach((_, i) => render(i));
      const best = focusLevel.indexOf(Math.max(...focusLevel));
      setChip(focusLevel[best] > 0.5 ? best : -1);
    };

    measure();
    revealHeader(section);

    const tl = pinTimeline(section, 2.2);
    const move = (i, from, to, at, extra = {}) =>
      tl.fromTo(states[i], { f: from, ...extra.from }, { f: to, ...extra.to, duration: extra.duration || 1.1, ease: 'power2.inOut', immediateRender: false, onUpdate: renderAll }, at);

    // Entrance: the cards spread out of the crossing
    move(0, 0.5, 0.5, 0, { from: { v: 0 }, to: { v: 1 }, duration: 0.8 });
    move(1, 0.5, 0.25, 0, { from: { v: 0 }, to: { v: 1 }, duration: 0.8 });
    move(2, 0.5, 0.75, 0, { from: { v: 0 }, to: { v: 1 }, duration: 0.8 });
    tl.addLabel('hold0').to({}, { duration: 0.9 });
    // Rotation 1
    tl.addLabel('step1');
    move(1, 0.25, 0.5, 'step1');
    move(0, 0.5, 0.75, 'step1');
    move(2, 0.75, 1.25, 'step1');
    tl.addLabel('hold1', '>').to({}, { duration: 0.9 });
    // Rotation 2
    tl.addLabel('step2');
    move(2, 1.25, 1.5, 'step2');
    move(1, 0.5, 0.75, 'step2');
    move(0, 0.75, 1.25, 'step2');
    tl.addLabel('hold2', '>').to({}, { duration: 0.8 });

    setChip = bindOrbitNav(section, tl, cleanups);
    bindFocusJump(cards, tl, cleanups);
    labelMode(section, tl, 'labels-off');

    // Clicking a satellite card brings it to the center
    cards.forEach((card, i) => {
      const handler = (e) => {
        if (card.classList.contains('is-focus')) return;
        e.preventDefault();
        scrollToY(labelScroll(tl, 'hold' + i), { duration: 1.1 });
      };
      card.addEventListener('click', handler);
      cleanups.push(() => card.removeEventListener('click', handler));
    });

    measure();
    renderAll();
    refreshCallbacks.add(() => { measure(); renderAll(); });
    anchorResolvers.projects = (variant) => {
      if (variant === 'release-stop') return labelScroll(tl, 'step1');
      return labelScroll(tl, variant === 'release' ? 'hold1' : 'hold0');
    };
  }

  /* ---------- SKILLS: every tool rides the loop, categories light up in turn ---------- */
  function buildSkills(cleanups) {
    const section = document.getElementById('skills');
    const stageEl = section.querySelector('.stage');
    const icons = [...section.querySelectorAll('.skill-icon-item')];
    const categories = [...section.querySelectorAll('.skill-category')];
    const iconGroups = [...section.querySelectorAll('.category-icons')];
    const slots = icons.length + 1; // one empty slot avoids collisions at the crossing
    const state = { spread: 0, rot: 0 };
    let drift = 0;
    let hovering = false;
    let catIndex = -1;

    icons.forEach((icon) => {
      icon.dataset.cat = icon.closest('.skill-category').dataset.cat;
    });

    const render = () => {
      for (let i = 0; i < icons.length; i++) {
        const p = screenPoint(0.5 + (i / slots) * state.spread + state.rot + drift);
        icons[i].style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;
      }
    };
    const setCategory = (idx) => {
      if (idx === catIndex) return;
      catIndex = idx;
      if (idx < 0) stageEl.removeAttribute('data-active-cat');
      else stageEl.setAttribute('data-active-cat', String(idx));
      categories.forEach((c, i) => c.classList.toggle('is-active', i === idx));
    };

    revealHeader(section);
    // Opacity-only reveal of the legend row: a transform on an ancestor would
    // become the containing block of the absolutely positioned icons.
    gsap.fromTo(section.querySelector('.skills-categories'), { opacity: 0 }, {
      opacity: 1,
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top 60%', end: 'top 15%', scrub: 0.6 },
    });

    const phaseTimes = [1.45, 2.5, 3.5];
    const tl = pinTimeline(section, 1.8);
    tl.fromTo(iconGroups, { opacity: 0 }, { opacity: 1, duration: 0.35, immediateRender: true }, 0)
      .fromTo(state, { spread: 0 }, { spread: 1, duration: 1, ease: 'power2.out', immediateRender: false, onUpdate: render }, 0)
      .fromTo(state, { rot: 0 }, { rot: 0.5, duration: 3, immediateRender: false, onUpdate: render }, 1)
      .fromTo(state, { spread: 1 }, { spread: 0, duration: 0.7, ease: 'power2.in', immediateRender: false, onUpdate: render }, 4.05)
      .fromTo(iconGroups, { opacity: 1 }, { opacity: 0, duration: 0.3, immediateRender: false }, 4.45)
      .addLabel('cat0', phaseTimes[0])
      .addLabel('cat1', phaseTimes[1])
      .addLabel('cat2', phaseTimes[2]);
    tl.eventCallback('onUpdate', () => {
      const t = tl.time();
      setCategory(t < 0.8 || t > 4.1 ? -1 : t < 2 ? 0 : t < 3 ? 1 : 2);
    });

    // Idle drift keeps the loop alive while the section is on screen
    const tick = (time, delta) => {
      if (hovering || document.hidden) return;
      drift += (delta / 1000) * 0.006;
      render();
    };
    ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: () => tl.scrollTrigger.end + window.innerHeight,
      onToggle: (self) => {
        if (self.isActive) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
      },
    });
    const enter = () => { hovering = true; };
    const leave = () => { hovering = false; };
    icons.forEach((icon) => {
      icon.addEventListener('mouseenter', enter);
      icon.addEventListener('mouseleave', leave);
    });

    // Category chips jump to their phase
    categories.forEach((cat, i) => {
      const headerEl = cat.querySelector('.category-header');
      headerEl.setAttribute('role', 'button');
      headerEl.setAttribute('tabindex', '0');
      const go = () => scrollToY(labelScroll(tl, 'cat' + i), { duration: 1 });
      const key = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      };
      headerEl.addEventListener('click', go);
      headerEl.addEventListener('keydown', key);
      cleanups.push(() => {
        headerEl.removeEventListener('click', go);
        headerEl.removeEventListener('keydown', key);
        headerEl.removeAttribute('role');
        headerEl.removeAttribute('tabindex');
      });
    });

    cleanups.push(() => {
      gsap.ticker.remove(tick);
      icons.forEach((icon) => {
        icon.style.translate = '';
        icon.removeEventListener('mouseenter', enter);
        icon.removeEventListener('mouseleave', leave);
      });
      stageEl.removeAttribute('data-active-cat');
      categories.forEach((c) => c.classList.remove('is-active'));
    });

    render();
    refreshCallbacks.add(render);
    anchorResolvers.skills = () => labelScroll(tl, 'cat0');
  }

  /* ---------- BEHIND THE SCENES: the pipeline steps sit on the four arms ---------- */
  function buildPipeline(cleanups) {
    const section = document.getElementById('behind-the-scenes');
    const header = section.querySelector('.section-header');
    const steps = [...section.querySelectorAll('.pipeline-step')];
    const targets = [0.2, 0.3, 0.7, 0.8];
    const sources = [0, 0.5, 0.5, 1];
    const states = steps.map(() => ({ p: 0 }));

    const render = (i) => {
      const p = states[i].p;
      const pt = screenPoint(lerp(sources[i], targets[i], easeOut(p)));
      gsap.set(steps[i], {
        x: pt.x,
        y: pt.y,
        xPercent: -50,
        yPercent: -50,
        scale: lerp(0.3, 1, p),
        opacity: clamp(p * 3, 0, 1),
      });
    };
    const renderAll = () => steps.forEach((_, i) => render(i));

    gsap.from(header, {
      opacity: 0,
      scale: 0.88,
      ease: 'power2.out',
      scrollTrigger: { trigger: section, start: 'top 75%', end: 'top 5%', scrub: 0.6 },
    });

    const tl = pinTimeline(section, 1.3);
    states.forEach((s, i) => {
      tl.fromTo(s, { p: 0 }, { p: 1, duration: 0.8, ease: 'power2.out', immediateRender: false, onUpdate: () => render(i) }, i * 0.14);
    });
    tl.addLabel('settled').to({}, { duration: 1.7 });
    labelMode(section, tl, 'labels-off');
    tl.eventCallback('onUpdate', () => {
      const live = Math.floor((tl.time() - 1.2) / 0.32);
      steps.forEach((step, i) => step.classList.toggle('is-live', i <= live));
    });

    cleanups.push(() => steps.forEach((step) => step.classList.remove('is-live')));

    renderAll();
    refreshCallbacks.add(renderAll);
    anchorResolvers['behind-the-scenes'] = () => labelScroll(tl, 'settled');
  }

  /* ---------- flow mode (phones, short screens): items swing in as they arrive ---------- */
  function buildFlowReveals() {
    document.querySelectorAll('main section:not(#hero) .section-header').forEach((header) => {
      gsap.from(header.children, {
        y: 26,
        opacity: 0,
        duration: 0.8,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: { trigger: header, start: 'top 92%', once: true },
      });
    });

    const groups = [
      '#about .about-text',
      '#about .about-icon-card',
      '#experience .timeline-item',
      '#projects .project-card',
      '#skills .skill-category',
      '#behind-the-scenes .pipeline-step',
    ];
    groups.forEach((selector) => {
      const els = gsap.utils.toArray(selector);
      els.forEach((el, i) => {
        const dir = i % 2 === 0 ? -1 : 1;
        gsap.from(el, {
          x: dir * 16,
          y: 36,
          rotation: dir * 2,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 94%', once: true },
        });
      });
    });

  }

  function buildContactReveal() {
    const section = document.getElementById('contact');
    gsap.from(section.querySelectorAll('.section-header > *, .contact-form'), {
      y: 36,
      opacity: 0,
      duration: 0.9,
      stagger: 0.08,
      ease: 'power3.out',
      scrollTrigger: { trigger: section, start: 'top 75%', once: true },
    });
    gsap.to(svg, {
      opacity: 0.55,
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top 80%', end: 'top 25%', scrub: true },
    });
  }

  /* ---------- setup ---------- */
  function runRefreshCallbacks() {
    refreshCallbacks.forEach((cb) => cb());
  }

  function init() {
    buildLUT();
    measureGeo();
    setActive(0);
    renderOrb(0);

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', () => {
      document.documentElement.classList.toggle('tab-hidden', document.hidden);
    });

    if (!HAS_GSAP) {
      document.documentElement.classList.remove('intro-pending');
      window.addEventListener('resize', () => { measureGeo(); computeStops(); onScroll(); });
      computeStops();
      onScroll();
      return;
    }

    ScrollTrigger.addEventListener('refreshInit', measureGeo);
    ScrollTrigger.addEventListener('refresh', () => {
      runRefreshCallbacks();
      computeStops();
      onScroll();
    });

    const mm = gsap.matchMedia();
    mm.add(
      {
        // `motion` and `reduce` are complementary so the callback always runs
        // (matchMedia only fires it when at least one condition matches).
        orbit: '(min-width: 1024px) and (min-height: 780px)',
        motion: '(prefers-reduced-motion: no-preference)',
        reduce: '(prefers-reduced-motion: reduce)',
      },
      (ctx) => {
        const { orbit, reduce } = ctx.conditions;
        const cleanups = [];
        measureGeo();

        if (!reduce) {
          buildHeroScrub();
          if (orbit) {
            document.documentElement.classList.add('orbit-mode');
            measureGeo();
            buildAbout(cleanups);
            buildExperience(cleanups);
            buildProjects(cleanups);
            buildSkills(cleanups);
            buildPipeline(cleanups);
          } else {
            buildFlowReveals();
          }
          buildContactReveal();
        }

        requestAnimationFrame(() => ScrollTrigger.refresh());

        return () => {
          cleanups.forEach((fn) => fn());
          refreshCallbacks.clear();
          Object.keys(anchorResolvers).forEach((key) => delete anchorResolvers[key]);
          document.documentElement.classList.remove('orbit-mode');
          stage.classList.remove('labels-min', 'labels-off');
        };
      }
    );

    if (!prefersReducedMotion()) {
      const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, 1200))]).then(playIntro);
    } else {
      document.documentElement.classList.remove('intro-pending');
    }

    // Re-measure once fonts and images have settled
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
    window.addEventListener('load', () => {
      ScrollTrigger.refresh();
      if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) setTimeout(() => scrollToY(anchorY(target.id), { immediate: true }), 60);
      }
    });

    // Keep the loop mapping in sync even when no ScrollTrigger exists (reduced motion)
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { measureGeo(); computeStops(); onScroll(); }, 200);
    });
    computeStops();
    onScroll();

    let langTimer = null;
    document.addEventListener('portfolio:languagechange', () => {
      clearTimeout(langTimer);
      langTimer = setTimeout(() => ScrollTrigger.refresh(), 120);
    });
  }

  return { init, goTo, scrollToY };
})();

/* ===========================
   INITIALIZATION
   =========================== */
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('particles-canvas');
  if (canvas) {
    new ParticleSystem(canvas);
  }

  initI18n();
  initSmoothScroll();
  initAnchors();
  initScrollChrome();
  initContactForm();
  initDownloadCV();
  LoopScene.init();
});
