/* ===========================
   TERMINAL EXPERIENCE
   - hero boot sequence (typed commands, skippable)
   - scroll-triggered "$ command" typing + scrambled headings (GSAP)
   - pipeline run, projects accordion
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
     PROJECTS: ls -la rows toggle their card
     --------------------------------------------------------- */
  let refreshTimer = null;
  const refreshTriggers = () => {
    if (!hasST) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 450);
  };

  function initProjects() {
    document.querySelectorAll('.proj-toggle').forEach((btn) => {
      const body = document.getElementById(btn.getAttribute('aria-controls'));
      if (!body) return;
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        body.classList.toggle('is-open', open);
        body.inert = !open;
        refreshTriggers();
      });
    });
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
      const rows = sec.querySelectorAll('[data-reveal-row]');
      const rowBodies = sec.querySelectorAll('[data-reveal-row] .proj-body-inner');
      const treeItems = sec.querySelectorAll('.tree li');

      // Initial (hidden) state — opacity only, so content stays in the a11y tree.
      if (cmd) cmd.textContent = '';
      gsap.set([title, label, subtitle].filter(Boolean), { opacity: 0 });
      gsap.set([label, subtitle].filter(Boolean), { y: 8 });
      gsap.set(items, { opacity: 0, y: 26 });
      gsap.set(rows, { opacity: 0, x: -12 });
      gsap.set(rowBodies, { clipPath: 'inset(0% 0% 100% 0%)' });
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
          if (rows.length) {
            tl.to(rows, { opacity: 1, x: 0, duration: 0.35, stagger: 0.1, ease: 'power2.out', clearProps: 'transform' }, '<0.15');
            tl.to(rowBodies, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, stagger: 0.12, ease: 'power2.out', clearProps: 'clipPath' }, '<0.1');
          }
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
