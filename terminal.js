/* ===========================
   TERMINAL EXPERIENCE
   - hero boot sequence (typed commands, skippable)
   - scroll-triggered "$ command" typing + scrambled headings (GSAP)
   - pipeline run, projects TUI explorer (tabs, packet walk, autoplay)
   - interactive shell (toggle with "/" or Ctrl/Cmd+K)
   Depends on: i18n.js (translations) and script.js (currentLang,
   setLanguage, scrollToTarget, openCV). GSAP is optional: without it
   (or with prefers-reduced-motion) every element stays fully visible.
   =========================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasST = hasGSAP && typeof window.ScrollTrigger !== 'undefined';
  const animate = hasST && !reduced;

  const getLang = () => (typeof currentLang !== 'undefined' ? currentLang : 'en');
  const t = (key) => {
    const dict = translations[getLang()] || translations.en;
    return dict[key] || translations.en[key] || key;
  };
  const fmt = (str, vars = {}) => str.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stripHtml = (s) => String(s).replace(/<[^>]*>/g, '');
  const locale = () => (getLang() === 'es' ? 'es-ES' : 'en-US');
  const makeCaret = () => {
    const c = document.createElement('span');
    c.className = 'typing-caret';
    c.setAttribute('aria-hidden', 'true');
    return c;
  };

  /* ---------------------------------------------------------
     HERO: "Last login" line + tmux clock
     --------------------------------------------------------- */
  const loginDate = new Date();

  function renderLastLogin() {
    const el = document.getElementById('last-login');
    if (!el) return;
    const d = loginDate;
    const date = d.toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric' });
    const time = d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    el.textContent = fmt(t('heroLastLogin'), { date: `${date} ${time}` });
  }

  function tickClock() {
    const el = document.getElementById('st-clock');
    if (!el || document.hidden) return;
    const d = new Date();
    const time = d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false });
    const date = d.toLocaleDateString(locale(), { day: '2-digit', month: 'short' });
    el.textContent = `${time} · ${date}`;
  }

  function initClock() {
    tickClock();
    setInterval(tickClock, 20000); // skipped while the tab is hidden
    document.addEventListener('visibilitychange', tickClock);
  }

  /* ---------------------------------------------------------
     HERO: boot sequence
     Steps are pre-rendered in the HTML; while <html> has
     .boot-armed (set in <head>), CSS hides steps that have not
     been reached yet. Any key / click / wheel / touch skips it.
     --------------------------------------------------------- */
  let bootDone = false;

  function runBoot() {
    const shell = document.getElementById('hero-shell');
    const hero = document.getElementById('hero');
    const skipBtn = document.getElementById('boot-skip');
    if (!shell) return;
    const steps = Array.from(shell.querySelectorAll('[data-step]'));
    const caret = makeCaret();
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    const listeners = [];
    const on = (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts);
      listeners.push(() => target.removeEventListener(type, fn, opts));
    };

    const finish = () => {
      if (bootDone) return;
      bootDone = true;
      timers.forEach(clearTimeout);
      listeners.forEach((off) => off());
      caret.remove();
      steps.forEach((step) => {
        step.dataset.state = 'done';
        const cmd = step.querySelector('.sh-cmd');
        if (cmd && cmd.dataset.cmd) cmd.textContent = cmd.dataset.cmd;
      });
      root.classList.add('boot-done');
    };

    if (!root.classList.contains('boot-armed') || root.classList.contains('boot-done')) {
      finish();
      return;
    }

    const skipKey = (e) => {
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
      finish();
    };
    on(window, 'keydown', skipKey, true);
    on(window, 'wheel', finish, { passive: true });
    on(window, 'touchstart', finish, { passive: true });
    if (hero) on(hero, 'pointerdown', finish);
    if (skipBtn) on(skipBtn, 'click', finish);

    let index = 0;
    const reveal = (step) => {
      caret.remove();
      step.dataset.state = 'done';
      step.querySelectorAll('.sh-out').forEach((out) => {
        out.classList.add('just-shown');
        out.addEventListener('animationend', () => out.classList.remove('just-shown'), { once: true });
      });
      later(next, 80);
    };

    const next = () => {
      if (bootDone) return;
      // The <head> failsafe may have revealed everything already.
      if (root.classList.contains('boot-done') || index >= steps.length) {
        finish();
        return;
      }
      const step = steps[index++];
      const cmd = step.querySelector('.sh-cmd');
      step.dataset.state = 'typing';
      if (!cmd) {
        reveal(step);
        return;
      }
      const full = cmd.dataset.cmd || cmd.textContent;
      cmd.textContent = '';
      cmd.after(caret);
      let n = 0;
      const typeChar = () => {
        if (bootDone) return;
        n += 1;
        cmd.textContent = full.slice(0, n);
        if (n < full.length) later(typeChar, 14 + Math.random() * 16);
        else later(() => reveal(step), 90);
      };
      later(typeChar, 60);
    };

    later(next, 180);
  }

  /* ---------------------------------------------------------
     PROJECTS: TUI explorer
     Repo list = WAI-ARIA tabs (automatic activation, roving
     tabindex); each tab panel holds a topology whose wires are
     drawn in SVG from the laid-out nodes, so CSS alone decides
     the (responsive) layout. A GSAP "walk" sends a glowing ball
     node to node (lighting each node it reaches, splitting at
     forks); it only runs for the visible panel while on screen.
     Autoplay cycles the repos after ~2 walks; any manual choice
     hands control to the visitor.
     --------------------------------------------------------- */
  let refreshTimer = null;
  const refreshTriggers = () => {
    if (!hasST) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 450);
  };

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const WALK = {
    speed: 230, // px per second along a wire
    minHop: 0.5, // shortest hop, so tiny gaps are still readable
    dwell: 0.2, // a node stays lit this long before the ball moves on
    phaseGap: 0.45, // pause between the stories of one diagram
    startDelay: 0.6, // let the nodes pop in first
    loopPause: 0.9, // pause after the last node, before looping
  };
  const AUTO_MIN_DWELL = 8; // seconds; the walk loops at least twice per repo
  const AUTO_FALLBACK_DWELL = 9; // when there is no walk (reduced motion)

  // "a>b:d:hv@1" -> { key: 'a>b', from: 'a', to: 'b', dashed: true, mode: 'hv' }
  function parseEdges(spec) {
    return (spec || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        const [pair, ...flags] = s.split('@')[0].split(':');
        const [from, to] = pair.split('>');
        return {
          key: `${from}>${to}`,
          from,
          to,
          dashed: flags.includes('d'),
          mode: flags.find((f) => f === 'h' || f === 'v' || f === 'hv') || 'auto',
        };
      });
  }

  // Orthogonal route between two boxes (offset* coords, unaffected by GSAP transforms).
  function route(A, B, mode) {
    const cxA = A.x + A.w / 2;
    const cyA = A.y + A.h / 2;
    const cxB = B.x + B.w / 2;
    const cyB = B.y + B.h / 2;
    let m = mode;
    if (m === 'auto') {
      // Leave through the side that faces the target; diagonal pairs follow the larger gap.
      const gapX = Math.max(B.x - (A.x + A.w), A.x - (B.x + B.w));
      const gapY = Math.max(B.y - (A.y + A.h), A.y - (B.y + B.h));
      if (gapY > -2 && gapX <= -2) m = 'v';
      else if (gapX > -2 && gapY <= -2) m = 'h';
      else m = gapY > gapX ? 'v' : 'h';
    }

    if (m === 'v') {
      const down = cyB > cyA;
      const y1 = down ? A.y + A.h : A.y;
      const y2 = down ? B.y : B.y + B.h;
      if (Math.abs(cxA - cxB) < 2) return [{ x: cxB, y: y1 }, { x: cxB, y: y2 }];
      // turn close to the source so forks share their first segment
      const my = y1 + (down ? 1 : -1) * Math.min(20, Math.abs(y2 - y1) / 2);
      return [{ x: cxA, y: y1 }, { x: cxA, y: my }, { x: cxB, y: my }, { x: cxB, y: y2 }];
    }
    const right = cxB > cxA;
    const x1 = right ? A.x + A.w : A.x;
    if (m === 'hv') {
      const y2 = cyB > cyA ? B.y : B.y + B.h;
      return [{ x: x1, y: cyA }, { x: cxB, y: cyA }, { x: cxB, y: y2 }];
    }
    const x2 = right ? B.x : B.x + B.w;
    if (Math.abs(cyA - cyB) < 2) return [{ x: x1, y: cyB }, { x: x2, y: cyB }];
    const mx = x1 + (right ? 1 : -1) * Math.min(24, Math.abs(x2 - x1) / 2);
    return [{ x: x1, y: cyA }, { x: mx, y: cyA }, { x: mx, y: cyB }, { x: x2, y: cyB }];
  }

  const dedupe = (pts) => pts.filter((pt, i) => i === 0 || Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y) > 0.5);

  // Polyline -> path with rounded corners.
  function roundedPath(pts, r = 9) {
    const p = dedupe(pts);
    const f = (n) => Math.round(n * 10) / 10;
    let d = `M${f(p[0].x)},${f(p[0].y)}`;
    for (let i = 1; i < p.length - 1; i += 1) {
      const a = p[i - 1];
      const b = p[i];
      const c = p[i + 1];
      const d1 = Math.hypot(b.x - a.x, b.y - a.y);
      const d2 = Math.hypot(c.x - b.x, c.y - b.y);
      const rr = Math.min(r, d1 / 2, d2 / 2);
      const s = { x: b.x + ((a.x - b.x) / d1) * rr, y: b.y + ((a.y - b.y) / d1) * rr };
      const e = { x: b.x + ((c.x - b.x) / d2) * rr, y: b.y + ((c.y - b.y) / d2) * rr };
      d += ` L${f(s.x)},${f(s.y)} Q${f(b.x)},${f(b.y)} ${f(e.x)},${f(e.y)}`;
    }
    const last = p[p.length - 1];
    return `${d} L${f(last.x)},${f(last.y)}`;
  }

  const svgEl = (tag, attrs) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };

  // Lays out frames + wires for one topology and returns the wire geometry.
  function drawTopo(topo, uid) {
    const grid = topo.querySelector('.topo-grid');
    const geom = {};
    if (!grid || !grid.offsetWidth) return geom;
    const box = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    const nodes = {};
    grid.querySelectorAll('[data-node]').forEach((n) => (nodes[n.dataset.node] = box(n)));

    // Scope frames wrap their member nodes.
    grid.querySelectorAll('[data-group]').forEach((g) => {
      const members = g.dataset.group.split(/\s+/).map((k) => nodes[k]).filter(Boolean);
      if (!members.length) return;
      const PAD_X = 12;
      const x0 = Math.min(...members.map((b) => b.x)) - PAD_X;
      const y0 = Math.min(...members.map((b) => b.y)) - 16;
      const x1 = Math.max(...members.map((b) => b.x + b.w)) + PAD_X;
      const y1 = Math.max(...members.map((b) => b.y + b.h)) + 12;
      Object.assign(g.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${y1 - y0}px` });
    });

    let svg = grid.querySelector('.topo-wires');
    if (!svg) {
      svg = svgEl('svg', { class: 'topo-wires', 'aria-hidden': 'true', focusable: 'false' });
      grid.prepend(svg);
    }
    const W = grid.offsetWidth;
    const H = grid.offsetHeight;
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.textContent = '';

    const defs = svgEl('defs', {});
    [['f', 'ah'], ['d', 'ah ah--d']].forEach(([k, cls]) => {
      const marker = svgEl('marker', {
        id: `ah-${uid}-${k}`,
        viewBox: '0 0 8 8',
        refX: '7.5',
        refY: '4',
        markerWidth: '7',
        markerHeight: '7',
        markerUnits: 'userSpaceOnUse',
        orient: 'auto',
      });
      marker.append(svgEl('path', { d: 'M0,0.6 L8,4 L0,7.4 z', class: cls }));
      defs.append(marker);
    });
    svg.append(defs);

    parseEdges(topo.dataset.edges).forEach((edge) => {
      const A = nodes[edge.from];
      const B = nodes[edge.to];
      if (!A || !B) return;
      const pts = dedupe(route(A, B, edge.mode));
      svg.append(
        svgEl('path', {
          d: roundedPath(pts),
          class: edge.dashed ? 'wire wire--d' : 'wire',
          'marker-end': `url(#ah-${uid}-${edge.dashed ? 'd' : 'f'})`,
        })
      );
      let len = 0;
      for (let i = 1; i < pts.length; i += 1) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      geom[edge.key] = { ...edge, pts, len };
    });
    return geom;
  }

  /* The walk: data-walk lists the hops in story order ("|" starts a new
     story once the previous one has landed). A hop leaves its source
     once the ball has reached it, so forks split naturally. Balls move
     with transforms; node glows are opacity-only overlays. */
  function buildWalk(topo, geom) {
    const grid = topo.querySelector('.topo-grid');
    const phases = (topo.dataset.walk || '')
      .split('|')
      .map((s) => s.trim().split(/\s+/).filter((k) => geom[k]))
      .filter((p) => p.length);
    if (!grid || !phases.length) return null;

    topo._balls = topo._balls || {};
    const ballFor = (key, dashed) => {
      let ball = topo._balls[key];
      if (!ball) {
        ball = document.createElement('span');
        ball.className = dashed ? 'pball pball--d' : 'pball';
        ball.setAttribute('aria-hidden', 'true');
        grid.append(ball);
        topo._balls[key] = ball;
      }
      return ball;
    };
    const hitOf = (node, dashed) => {
      const el = grid.querySelector(`[data-node="${node}"]`);
      return el && el.querySelector(dashed ? '.tnode-hit--d' : '.tnode-hit:not(.tnode-hit--d)');
    };

    const tl = gsap.timeline({ paused: true, delay: WALK.startDelay, repeat: -1, repeatDelay: WALK.loopPause });
    const flash = (node, dashed, at, holdUntil, fade) => {
      const hit = hitOf(node, dashed);
      if (!hit) return;
      // keyframes (not fromTo) so nothing glows while the loop waits or rewinds
      tl.to(hit, {
        keyframes: [
          { opacity: 1, duration: 0.12, ease: 'power1.out' },
          { opacity: 1, duration: Math.max(0.01, holdUntil - at - 0.12) },
          { opacity: 0, duration: fade, ease: 'power2.out' },
        ],
      }, at);
    };

    let phaseStart = 0;
    let end = 0;
    phases.forEach((keys) => {
      const hops = keys.map((k) => geom[k]);
      const targets = new Set(hops.map((h) => h.to));
      const arrive = {};
      const leave = {};
      // roots light up as the story starts
      hops.forEach((h) => {
        if (!targets.has(h.from) && !(h.from in arrive)) arrive[h.from] = phaseStart;
      });
      hops.forEach((h) => {
        const t0 = (h.from in arrive ? arrive[h.from] : phaseStart) + WALK.dwell;
        const dur = Math.max(WALK.minHop, h.len / WALK.speed);
        const ball = ballFor(h.key, h.dashed);
        tl.set(ball, { x: h.pts[0].x, y: h.pts[0].y }, t0);
        tl.to(ball, { opacity: 1, duration: 0.08, ease: 'none' }, t0);
        let at = t0;
        for (let i = 1; i < h.pts.length; i += 1) {
          const seg = Math.hypot(h.pts[i].x - h.pts[i - 1].x, h.pts[i].y - h.pts[i - 1].y);
          const d = (seg / h.len) * dur;
          tl.to(ball, { x: h.pts[i].x, y: h.pts[i].y, duration: d, ease: 'none' }, at);
          at += d;
        }
        tl.to(ball, { opacity: 0, duration: 0.1, ease: 'none' }, at - 0.04);
        if (!(h.to in arrive)) arrive[h.to] = at;
        leave[h.from] = Math.max(leave[h.from] || 0, t0);
        end = Math.max(end, at);
      });
      // each reached node glows until its ball moves on (sinks: a short hold)
      Object.keys(arrive).forEach((node) => {
        const out = hops.find((h) => h.from === node);
        const into = hops.find((h) => h.to === node);
        const dashed = (out || into).dashed;
        if (node in leave) flash(node, dashed, arrive[node], leave[node] + 0.12, 0.35);
        else flash(node, dashed, arrive[node], arrive[node] + 0.35, 0.55);
      });
      phaseStart = end + WALK.phaseGap;
    });
    tl.to({}, { duration: 0.95 }, end); // let the last glow fade before looping
    return tl;
  }

  let projectsUI = null;

  function initProjects() {
    const root = document.getElementById('pexp');
    if (!root) return;
    const body = root.querySelector('.pexp-body');
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const topos = panels.map((p) => p && p.querySelector('.topo'));
    const fills = tabs.map((tab) => tab.querySelector('.pexp-tab-fill'));
    const countEl = document.getElementById('pexp-count');
    const stepEl = document.getElementById('pexp-step-cur');
    const pathEl = document.getElementById('pexp-path');
    const prevBtn = document.getElementById('pexp-prev');
    const nextBtn = document.getElementById('pexp-next');
    const autoBtn = document.getElementById('pexp-auto');
    let current = Math.max(0, tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'));
    let onScreen = false;
    let switchTl = null;
    let walks = [];

    // Glow overlays (one per colour) inside every node.
    if (animate) {
      root.querySelectorAll('.tnode').forEach((node) => {
        ['tnode-hit', 'tnode-hit tnode-hit--d'].forEach((cls) => {
          const hit = document.createElement('span');
          hit.className = cls;
          hit.setAttribute('aria-hidden', 'true');
          node.append(hit);
        });
      });
    }

    /* ---- walk playback: only the visible panel, only on screen ---- */
    const syncWalks = () => {
      walks.forEach((tl, i) => {
        if (!tl) return;
        if (onScreen && i === current) {
          if (tl.paused()) tl.play();
        } else if (!tl.paused()) {
          tl.pause();
        }
      });
    };
    const restartWalk = (delayed = true) => {
      walks.forEach((tl, i) => {
        if (tl && i !== current) tl.pause(0);
      });
      const tl = walks[current];
      if (!tl) return;
      tl.pause(0);
      // restart(true) honours the timeline delay so nodes can pop in first
      if (onScreen) tl.restart(delayed);
    };
    const drawAll = () => {
      walks.forEach((tl) => tl && tl.kill());
      // a killed walk leaves balls/glows where they were; new walks must start from dark
      if (animate) gsap.set(root.querySelectorAll('.pball, .tnode-hit'), { opacity: 0 });
      walks = topos.map((topo, i) => {
        if (!topo) return null;
        const geom = drawTopo(topo, i + 1);
        return animate ? buildWalk(topo, geom) : null;
      });
      // geometry changed: restart the visible walk without the intro delay
      restartWalk(false);
      syncWalks();
      auto.dwell = dwellFor(current);
    };

    /* ---- autoplay ---- */
    const dwellFor = (i) => {
      const tl = walks[i];
      if (!tl) return AUTO_FALLBACK_DWELL;
      const cycle = tl.duration() + WALK.loopPause;
      const loops = Math.max(2, Math.ceil(AUTO_MIN_DWELL / cycle));
      return WALK.startDelay + loops * cycle;
    };
    const auto = { enabled: !reduced, elapsed: 0, dwell: AUTO_FALLBACK_DWELL, inView: false, hover: false, focus: false, raf: 0, last: 0 };
    const autoRunning = () => auto.enabled && auto.inView && !document.hidden && !auto.hover && !auto.focus;
    const paintFill = () => {
      fills.forEach((fill, i) => {
        if (fill) fill.style.transform = `scaleX(${i === current && auto.enabled ? Math.min(1, auto.elapsed / auto.dwell) : 0})`;
      });
    };
    const tick = (now) => {
      auto.raf = 0;
      if (!autoRunning()) {
        auto.last = 0;
        return;
      }
      if (auto.last) auto.elapsed += Math.min(0.25, (now - auto.last) / 1000);
      auto.last = now;
      if (auto.elapsed >= auto.dwell) {
        select(current + 1, { by: 'auto' });
      } else {
        paintFill();
      }
      auto.raf = requestAnimationFrame(tick);
    };
    const syncAuto = () => {
      root.classList.toggle('is-auto', auto.enabled);
      if (autoBtn) autoBtn.setAttribute('aria-pressed', String(auto.enabled));
      paintFill();
      if (autoRunning() && !auto.raf) {
        auto.last = 0;
        auto.raf = requestAnimationFrame(tick);
      }
    };
    const stopAuto = () => {
      if (!auto.enabled) return;
      auto.enabled = false;
      syncAuto();
    };

    /* ---- switching ---- */
    const transitionIn = (panel) => {
      if (!animate || !panel) return;
      if (switchTl) switchTl.kill();
      const nodes = panel.querySelectorAll('.tnode');
      const scenery = panel.querySelectorAll('.topo-wires, .tgroup');
      const info = panel.querySelectorAll('.pexp-desc, .project-tags, .project-link');
      const title = panel.querySelector('.pexp-title-text');
      switchTl = gsap.timeline();
      switchTl
        .fromTo(nodes, { autoAlpha: 0, y: 10, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(1.6)', stagger: 0.05, clearProps: 'transform' })
        .fromTo(scenery, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power1.out' }, 0.18)
        .fromTo(info, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform' }, 0.05);
      if (title && window.ScrambleTextPlugin) {
        const prev = scrambles.get(title);
        if (prev) prev.kill();
        const key = title.getAttribute('data-i18n');
        const finalText = key ? t(key) : title.textContent;
        const tween = gsap.to(title, {
          duration: 0.55,
          ease: 'none',
          scrambleText: { text: finalText, chars: '01<>/\\_-=+*#', speed: 0.8, revealDelay: 0.05 },
          onComplete: () => scrambles.delete(title),
        });
        scrambles.set(title, tween);
      }
    };

    // by: 'user' (click/keys/prev/next) stops autoplay; 'auto' keeps it going.
    function select(i, { focus = false, by = 'user' } = {}) {
      const next = (i + tabs.length) % tabs.length;
      if (by === 'user') stopAuto();
      if (focus) tabs[next].focus();
      if (next === current) return;
      current = next;
      tabs.forEach((tab, j) => {
        const on = j === next;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        if (panels[j]) panels[j].hidden = !on;
      });
      const n = String(next + 1).padStart(2, '0');
      if (countEl) countEl.textContent = String(next + 1);
      if (stepEl) stepEl.textContent = n;
      if (pathEl) pathEl.textContent = `~/projects/${tabs[next].dataset.path || ''}`;
      auto.elapsed = 0;
      auto.dwell = dwellFor(next);
      paintFill();
      restartWalk(true);
      transitionIn(panels[next]);
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', (e) => {
        let target = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') target = i + 1;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') target = i - 1;
        else if (e.key === 'Home') target = 0;
        else if (e.key === 'End') target = tabs.length - 1;
        else if (e.key === 'Enter' && !e.repeat) {
          // lazygit-style: Enter on the selected repo opens it
          const link = panels[i] && panels[i].querySelector('.project-link');
          if (link) {
            e.preventDefault();
            link.click();
          }
          return;
        }
        if (target === null) return;
        e.preventDefault();
        select(target, { focus: true });
      });
    });
    if (prevBtn) prevBtn.addEventListener('click', () => select(current - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => select(current + 1));
    if (autoBtn) {
      autoBtn.addEventListener('click', () => {
        auto.enabled = !auto.enabled;
        if (auto.enabled && auto.elapsed >= auto.dwell) auto.elapsed = 0;
        syncAuto();
      });
    }

    // 1-3 jump straight to a repo — only while focus is inside the explorer,
    // so typing digits in the hero prompt or the CLI drawer is never hijacked.
    root.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= tabs.length) {
        e.preventDefault();
        select(n - 1, { focus: true });
      }
    });

    // Autoplay holds while the visitor reads (mouse over the panes) or navigates inside them.
    if (body) {
      body.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        auto.hover = true;
      });
      body.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        auto.hover = false;
        syncAuto();
      });
      body.addEventListener('focusin', () => {
        auto.focus = true;
      });
      body.addEventListener('focusout', (e) => {
        if (e.relatedTarget && body.contains(e.relatedTarget)) return;
        auto.focus = false;
        syncAuto();
      });
    }
    document.addEventListener('visibilitychange', syncAuto);

    drawAll();
    if ('ResizeObserver' in window) {
      let raf = 0;
      const ro = new ResizeObserver(() => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(drawAll);
      });
      topos.forEach((topo) => topo && ro.observe(topo.querySelector('.topo-grid')));
    } else {
      window.addEventListener('resize', drawAll);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
    window.addEventListener('load', drawAll, { once: true });
    document.addEventListener('langchange', () => requestAnimationFrame(drawAll));

    if ('IntersectionObserver' in window) {
      // Balls run whenever the window is near the viewport…
      new IntersectionObserver(
        (entries) => {
          const was = onScreen;
          onScreen = entries[0].isIntersecting;
          if (onScreen && !was) restartWalk(true);
          syncWalks();
        },
        { rootMargin: '80px 0px' }
      ).observe(root);
      // …autoplay only counts while a good part of it is actually visible.
      new IntersectionObserver(
        (entries) => {
          const e = entries[0];
          auto.inView = e.intersectionRatio >= 0.4 || e.intersectionRect.height >= window.innerHeight * 0.6;
          syncAuto();
        },
        { threshold: [0, 0.2, 0.4, 0.6, 0.8] }
      ).observe(root);
    } else {
      onScreen = true;
      auto.inView = true;
      syncWalks();
    }
    syncAuto();

    projectsUI = {
      // Called by the section reveal: hide the first diagram so it can pop in.
      prepareIntro() {
        const panel = panels[current];
        if (!panel) return;
        gsap.set(panel.querySelectorAll('.tnode'), { autoAlpha: 0 });
        gsap.set(panel.querySelectorAll('.topo-wires, .tgroup'), { autoAlpha: 0 });
      },
      playIntro() {
        const panel = panels[current];
        if (!panel) return;
        gsap.fromTo(panel.querySelectorAll('.tnode'), { autoAlpha: 0, y: 12, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: 'back.out(1.7)', stagger: 0.07, clearProps: 'transform' });
        gsap.to(panel.querySelectorAll('.topo-wires, .tgroup'), { autoAlpha: 1, duration: 0.6, delay: 0.25, ease: 'power1.out' });
        restartWalk(true);
      },
    };
  }

  /* ---------------------------------------------------------
     BEHIND THE SCENES: CI run (queued -> running -> success)
     --------------------------------------------------------- */
  const STATE_KEYS = { queued: 'btsQueued', running: 'btsRunning', success: 'btsSuccess' };

  function setStageState(stage, state) {
    stage.dataset.state = state;
    const label = stage.querySelector('.stage-state');
    if (label) {
      label.setAttribute('data-i18n', STATE_KEYS[state]);
      label.textContent = t(STATE_KEYS[state]);
    }
  }

  function preparePipeline() {
    const run = document.getElementById('pipeline-run');
    if (!run) return null;
    const stages = Array.from(run.querySelectorAll('.stage'));
    if (!animate) {
      run.dataset.state = 'success';
      return null;
    }
    run.dataset.state = 'running';
    stages.forEach((s) => setStageState(s, 'queued'));
    // Appends the run to a section timeline, starting at its "pipeline" label.
    return (tl) => {
      const STEP = 0.34;
      stages.forEach((stage, i) => {
        tl.add(() => setStageState(stage, 'running'), `pipeline+=${i * STEP}`);
        tl.add(() => setStageState(stage, 'success'), `pipeline+=${i * STEP + STEP - 0.04}`);
      });
      tl.add(() => {
        run.dataset.state = 'success';
      }, `pipeline+=${stages.length * STEP + 0.05}`);
    };
  }

  /* ---------------------------------------------------------
     SECTION REVEALS (GSAP + ScrollTrigger)
     $ command types itself, heading scrambles in, output fades up.
     --------------------------------------------------------- */
  const scrambles = new Map();

  function initReveals() {
    if (!animate) return;
    const plugins = [ScrollTrigger];
    if (window.TextPlugin) plugins.push(TextPlugin);
    if (window.ScrambleTextPlugin) plugins.push(ScrambleTextPlugin);
    gsap.registerPlugin(...plugins);

    const playPipeline = preparePipeline();

    document.querySelectorAll('[data-section]').forEach((sec) => {
      const cmd = sec.querySelector('.cmd-text');
      const title = sec.querySelector('.section-title');
      const label = sec.querySelector('.section-label');
      const subtitle = sec.querySelector('.section-subtitle');
      const items = sec.querySelectorAll('[data-reveal]');
      const explorer = sec.id === 'projects' ? projectsUI : null;
      const treeItems = sec.querySelectorAll('.tree li');

      // Initial (hidden) state — opacity only, so content stays in the a11y tree.
      if (cmd) cmd.textContent = '';
      gsap.set([title, label, subtitle].filter(Boolean), { opacity: 0 });
      gsap.set([label, subtitle].filter(Boolean), { y: 8 });
      gsap.set(items, { opacity: 0, y: 26 });
      if (explorer) explorer.prepareIntro();
      gsap.set(treeItems, { opacity: 0, x: -8 });

      ScrollTrigger.create({
        trigger: sec,
        start: 'top 82%',
        once: true,
        onEnter: () => {
          const tl = gsap.timeline();
          if (cmd) {
            const full = cmd.dataset.cmd || '';
            const caret = makeCaret();
            cmd.after(caret);
            if (window.TextPlugin) {
              tl.to(cmd, { duration: Math.min(0.8, full.length * 0.026), text: { value: full }, ease: 'none' });
            } else {
              tl.add(() => (cmd.textContent = full));
            }
            tl.add(() => caret.remove());
          }
          if (label) tl.to(label, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, '>-0.05');
          if (title) {
            tl.set(title, { opacity: 1 }, '<');
            if (window.ScrambleTextPlugin) {
              const finalText = title.textContent;
              title.textContent = '';
              const tween = gsap.to(title, {
                duration: 0.75,
                ease: 'none',
                scrambleText: { text: finalText, chars: '01<>/\\_-=+*#$%', speed: 0.7, revealDelay: 0.1 },
                onComplete: () => scrambles.delete(title),
              });
              scrambles.set(title, tween);
              tl.add(tween, '<');
            }
          }
          if (subtitle) tl.to(subtitle, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, '<0.15');
          if (items.length) {
            tl.to(items, { opacity: 1, y: 0, duration: 0.55, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }, '<0.1');
          }
          if (explorer) tl.add(() => explorer.playIntro(), '<0.3');
          if (treeItems.length) {
            tl.to(treeItems, { opacity: 1, x: 0, duration: 0.22, stagger: 0.016, ease: 'power1.out', clearProps: 'transform' }, '<0.1');
          }
          if (sec.id === 'behind-the-scenes' && playPipeline) {
            tl.addLabel('pipeline', '<0.25');
            playPipeline(tl);
          }
        },
      });
    });

    // git log graph line draws as you scroll through the timeline
    const fill = document.querySelector('.gitlog-line-fill');
    if (fill) {
      gsap.fromTo(
        fill,
        { scaleY: 0 },
        { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#gitlog', start: 'top 75%', end: 'bottom 65%', scrub: 0.5 } }
      );
    }

    // Hero window recedes slightly as you scroll past it
    const heroWin = document.getElementById('hero-window');
    if (heroWin) {
      gsap.to(heroWin, {
        scale: 0.965,
        y: 30,
        opacity: 0.45,
        ease: 'none',
        scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
      });
    }

    // Footer wordmark: the faded name rises into place when the footer comes into view
    const wordmark = document.querySelector('.footer-wordmark span');
    if (wordmark) {
      gsap.from(wordmark, {
        yPercent: 45,
        opacity: 0,
        duration: 1.4,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.footer-wordmark', start: 'top bottom-=40', once: true },
      });
    }

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* ---------------------------------------------------------
     INTERACTIVE SHELL
     The log is stored as data and re-rendered from translations,
     so switching language re-translates previous output too.
     --------------------------------------------------------- */
  const SECTIONS = {
    about: { id: 'about', key: 'navAbout' },
    experience: { id: 'experience', key: 'navExperience' },
    certs: { id: 'certifications', key: 'navCertsFull' },
    projects: { id: 'projects', key: 'navProjects' },
    skills: { id: 'skills', key: 'navSkills' },
    pipeline: { id: 'behind-the-scenes', key: 'btsTitle' },
    contact: { id: 'contact', key: 'contactTitle' },
  };
  const ALIASES = {
    bts: 'pipeline',
    'behind-the-scenes': 'pipeline',
    certifications: 'certs',
    certificaciones: 'certs',
    badges: 'certs',
    home: 'top',
    hero: 'top',
    '~': 'top',
    '?': 'help',
    man: 'help',
    cls: 'clear',
    quit: 'exit',
    q: 'exit',
    resume: 'cv',
    links: 'social',
  };
  const COMPLETIONS = ['help', 'ls', ...Object.keys(SECTIONS), 'cv', 'social', 'whoami', 'lang', 'clear', 'exit'];
  const PS1 =
    '<span class="ps1">david@devops</span><span class="ps1-sep">:</span><span class="ps1-path">~</span><span class="ps1-sign">$</span> ';

  const shell = { open: false, log: [], history: [], hIndex: 0, opener: null };
  let els = {};

  const resolveVars = (vars = {}) => {
    const out = {};
    Object.keys(vars).forEach((k) => {
      const v = vars[k];
      out[k] = v && typeof v === 'object' && v.key ? t(v.key) : v;
    });
    return out;
  };

  const link = (cmd, text = cmd) => `<button type="button" class="cli-link" data-run="${esc(cmd)}">${esc(text)}</button>`;

  function renderEntry(entry) {
    const div = document.createElement('div');
    div.className = 'cli-entry';
    switch (entry.type) {
      case 'cmd':
        div.classList.add('cli-cmdline');
        div.innerHTML = `${PS1}<span class="sh-cmd">${esc(entry.text)}</span>`;
        break;
      case 'text':
        div.classList.add(entry.cls || 'cli-out');
        div.textContent = fmt(t(entry.key), resolveVars(entry.vars));
        break;
      case 'raw':
        div.classList.add(entry.cls || 'cli-out');
        div.textContent = entry.text;
        break;
      case 'help': {
        const goto = (k) => fmt(t('termHelpGoto'), { section: t(SECTIONS[k].key) });
        const rows = [
          [link('help'), t('termHelpHelp')],
          [link('ls'), t('termHelpLs')],
          ...Object.keys(SECTIONS).map((k) => [link(k), goto(k)]),
          [link('cv'), t('termHelpCv')],
          [link('social'), t('termHelpSocial')],
          [link('whoami'), t('termHelpWhoami')],
          [`${link('lang en', 'lang en')} | ${link('lang es', 'es')}`, t('termHelpLang')],
          [link('clear'), t('termHelpClear')],
          [link('exit'), t('termHelpExit')],
        ];
        div.innerHTML =
          `<div class="cli-out">${esc(t('termHelpTitle'))}</div>` +
          `<div class="cli-help">${rows.map(([c, d]) => `<span>${c}</span><span class="cli-out">${esc(d)}</span>`).join('')}</div>`;
        break;
      }
      case 'ls':
        div.innerHTML =
          `<div class="cli-row">` +
          Object.keys(SECTIONS).map((k) => link(k, `${k}/`)).join('') +
          link('cv', getLang() === 'es' ? 'CV-Español.pdf' : 'CV-English.pdf') +
          `</div>`;
        break;
      case 'social':
        div.innerHTML =
          `<div class="cli-row">` +
          `<a class="cli-link" href="https://github.com/DavidFG16" target="_blank" rel="noopener noreferrer">github.com/DavidFG16</a>` +
          `<a class="cli-link" href="https://www.linkedin.com/in/davidfgamboa/" target="_blank" rel="noopener noreferrer">linkedin.com/in/davidfgamboa</a>` +
          `<a class="cli-link" href="https://wa.me/573216385433" target="_blank" rel="noopener noreferrer">WhatsApp</a>` +
          `</div>`;
        break;
      case 'whoami':
        div.innerHTML =
          `<span class="cli-strong">David Gamboa</span><span class="cli-out"> — ${esc(stripHtml(t('heroTitle')))}</span>\n` +
          `<span class="cli-ok">● ${esc(t('heroBadge'))}</span>`;
        break;
      default:
        break;
    }
    return div;
  }

  function scrollLogToEnd() {
    if (els.body) els.body.scrollTop = els.body.scrollHeight;
  }

  function push(entry) {
    shell.log.push(entry);
    if (shell.log.length > 200) shell.log.shift();
    if (els.log) els.log.appendChild(renderEntry(entry));
    scrollLogToEnd();
  }

  function rerenderLog() {
    if (!els.log) return;
    els.log.textContent = '';
    shell.log.forEach((e) => els.log.appendChild(renderEntry(e)));
    scrollLogToEnd();
  }

  function goTo(id) {
    if (window.innerWidth <= 640) closeShell(false);
    if (typeof scrollToTarget === 'function') scrollToTarget(id === 'top' ? 0 : `#${id}`);
  }

  function runCommand(raw) {
    const input = String(raw || '').trim();
    push({ type: 'cmd', text: input });
    if (!input) return;
    shell.history.push(input);
    shell.hIndex = shell.history.length;

    const parts = input.split(/\s+/);
    const first = parts[0];
    let cmd = first.toLowerCase();
    cmd = ALIASES[cmd] || cmd;

    if (cmd === 'cd') {
      const target = (parts[1] || '').replace(/^[~./]+/, '').replace(/\/$/, '').toLowerCase();
      cmd = target ? ALIASES[target] || target : 'top';
      if (!SECTIONS[cmd] && cmd !== 'top') {
        push({ type: 'text', key: 'termCdError', vars: { dir: parts[1] }, cls: 'cli-err' });
        return;
      }
    }
    if (cmd === 'sudo') {
      push({ type: 'text', key: 'termSudo', cls: 'cli-err' });
      return;
    }
    if (SECTIONS[cmd]) {
      const s = SECTIONS[cmd];
      push({ type: 'text', key: 'termNavigating', vars: { section: { key: s.key } }, cls: 'cli-info' });
      goTo(s.id);
      return;
    }

    switch (cmd) {
      case 'help':
        push({ type: 'help' });
        break;
      case 'ls':
        push({ type: 'ls' });
        break;
      case 'top':
        push({ type: 'raw', text: '↑ ~', cls: 'cli-info' });
        goTo('top');
        break;
      case 'cv': {
        const file = typeof openCV === 'function' ? openCV() : '';
        push({ type: 'text', key: 'termOpening', vars: { file }, cls: 'cli-ok' });
        break;
      }
      case 'social':
        push({ type: 'social' });
        break;
      case 'whoami':
        push({ type: 'whoami' });
        break;
      case 'lang': {
        const l = (parts[1] || '').toLowerCase();
        if (l === 'en' || l === 'es') {
          setLanguage(l);
          push({ type: 'text', key: 'termLangSet', vars: { lang: l.toUpperCase() }, cls: 'cli-ok' });
        } else {
          push({ type: 'text', key: 'termLangUsage', cls: 'cli-err' });
        }
        break;
      }
      case 'clear':
        shell.log = [];
        rerenderLog();
        break;
      case 'exit':
        closeShell();
        break;
      default:
        push({ type: 'text', key: 'termNotFound', vars: { cmd: first }, cls: 'cli-err' });
    }
  }

  // On touch screens, focusing the input would pop the virtual keyboard over
  // the sheet; focus the dialog instead and let the user tap the prompt.
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  function openShell({ withHelp = true, focusInput = true } = {}) {
    if (!els.cli) return;
    if (shell.open) {
      els.input.focus({ preventScroll: true });
      return;
    }
    shell.open = true;
    shell.opener = document.activeElement;
    els.cli.hidden = false;
    void els.cli.offsetWidth; // commit initial state so the transition runs
    els.cli.classList.add('is-open');
    if (els.toggle) els.toggle.setAttribute('aria-expanded', 'true');
    if (!shell.log.length) {
      push({ type: 'text', key: 'termWelcome', cls: 'cli-ok' });
      if (withHelp) push({ type: 'help' });
    }
    (focusInput ? els.input : els.cli).focus({ preventScroll: true });
  }

  function closeShell(restoreFocus = true) {
    if (!shell.open) return;
    shell.open = false;
    els.cli.classList.remove('is-open');
    if (els.toggle) els.toggle.setAttribute('aria-expanded', 'false');
    setTimeout(() => {
      if (!shell.open) els.cli.hidden = true;
    }, reduced ? 0 : 230);
    if (restoreFocus) {
      const back =
        shell.opener && shell.opener !== document.body && document.contains(shell.opener) ? shell.opener : els.toggle;
      if (back) back.focus({ preventScroll: true });
    }
  }

  function initShell() {
    els = {
      cli: document.getElementById('cli'),
      body: document.getElementById('cli-body'),
      log: document.getElementById('cli-log'),
      form: document.getElementById('cli-form'),
      input: document.getElementById('cli-input'),
      close: document.getElementById('cli-close'),
      toggle: document.getElementById('term-toggle'),
      heroForm: document.getElementById('hero-cli-form'),
      heroInput: document.getElementById('hero-cli'),
    };
    if (!els.cli || !els.input) return;

    els.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = els.input.value;
      els.input.value = '';
      runCommand(value);
    });

    els.input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        if (!shell.history.length) return;
        e.preventDefault();
        shell.hIndex = Math.max(0, shell.hIndex - 1);
        els.input.value = shell.history[shell.hIndex] || '';
      } else if (e.key === 'ArrowDown') {
        if (!shell.history.length) return;
        e.preventDefault();
        shell.hIndex = Math.min(shell.history.length, shell.hIndex + 1);
        els.input.value = shell.history[shell.hIndex] || '';
      } else if (e.key === 'Tab' && !e.shiftKey) {
        const v = els.input.value.trim().toLowerCase();
        if (!v || v.includes(' ')) return; // let Tab move focus normally
        const matches = COMPLETIONS.filter((c) => c.startsWith(v));
        if (matches.length === 1) {
          e.preventDefault();
          els.input.value = matches[0] === 'lang' ? 'lang ' : matches[0];
        } else if (matches.length > 1) {
          e.preventDefault();
          push({ type: 'raw', text: matches.join('  '), cls: 'cli-out' });
        }
      } else if ((e.key === 'l' || e.key === 'L') && e.ctrlKey) {
        e.preventDefault();
        shell.log = [];
        rerenderLog();
      }
    });

    els.log.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-run]');
      if (!btn) return;
      runCommand(btn.dataset.run);
      if (shell.open && finePointer) els.input.focus({ preventScroll: true });
    });

    if (els.close) els.close.addEventListener('click', () => closeShell());
    if (els.toggle) {
      els.toggle.addEventListener('click', (e) => {
        if (shell.open) closeShell();
        // e.detail === 0 → activated from the keyboard
        else openShell({ focusInput: finePointer || e.detail === 0 });
      });
    }

    // The idle prompt at the end of the hero boot is live too.
    if (els.heroForm && els.heroInput) {
      els.heroForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const value = els.heroInput.value.trim();
        els.heroInput.value = '';
        openShell({ withHelp: !value });
        if (value) runCommand(value);
      });
    }

    document.addEventListener('keydown', (e) => {
      const el = e.target;
      const tag = (el && el.tagName ? el.tagName : '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (el && el.isContentEditable);

      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) {
        e.preventDefault();
        if (shell.open) closeShell();
        else openShell();
        return;
      }
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openShell();
        return;
      }
      if (e.key === 'Escape') {
        const menu = document.getElementById('mobile-menu');
        if (shell.open) {
          e.preventDefault();
          closeShell();
        } else if (menu && menu.classList.contains('active') && typeof toggleMobileMenu === 'function') {
          toggleMobileMenu(false);
          const burger = document.getElementById('hamburger');
          if (burger) burger.focus();
        }
      }
    });
  }

  /* ---------------------------------------------------------
     LANGUAGE CHANGES: re-render generated text
     --------------------------------------------------------- */
  function onLangChange() {
    // A heading mid-scramble would otherwise finish in the old language.
    scrambles.forEach((tween, el) => {
      tween.kill();
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    scrambles.clear();
    renderLastLogin();
    tickClock();
    rerenderLog();
    refreshTriggers();
  }

  /* ---------------------------------------------------------
     INIT (runs after script.js has set up Lenis + language)
     --------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    renderLastLogin();
    initClock();
    runBoot();
    initProjects();
    initReveals();
    if (!animate) preparePipeline();
    initShell();
    document.addEventListener('langchange', onLangChange);
  });
})();
