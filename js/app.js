/*
 * App: navigation, header clock, the rolling page counter while "searching",
 * subpage rotation, auto refresh, keyboard and remote control.
 */
(function () {
  'use strict';

  const { Page, COLS, ROWS, render } = window.Teletext;
  const { PAGES, notFound, errorPage } = window.Pages;
  const I = window.I18N;

  const screen = document.getElementById('screen');
  const stage = document.getElementById('stage');
  const rowEls = [];
  for (let r = 0; r < ROWS; r++) {
    const d = document.createElement('div');
    d.className = 'row';
    screen.appendChild(d);
    rowEls.push(d);
  }

  const S = {
    cur: null,       // page currently shown
    target: null,    // page being searched for
    entry: '',       // digits typed so far
    roll: 100,       // number shown in the header while searching
    hold: false,
    subs: [],
    sub: 0,
    result: null,
    ctx: { state: {} },
    nav: 0,          // navigation token, so stale loads are dropped
  };
  let rollTimer = null;
  let rotateTimer = null;
  let refreshTimer = null;
  let entryTimer = null;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pageNumbers = () => Object.keys(PAGES).map(Number).sort((a, b) => a - b);

  /* ---------- header row ---------- */

  const p2 = (n) => String(n).padStart(2, '0');

  function drawHeader() {
    const h = new Page();
    const now = new Date();
    let left;
    if (S.hold) left = 'HOLD';
    else if (S.entry) left = 'P' + S.entry.padEnd(3, '-');
    else left = 'P' + (S.target || S.cur || 100);
    const counter = S.target ? S.roll : S.cur || 100;
    const date = `${I.t('dowShort')[now.getDay()]} ${p2(now.getDate())} ${I.t('monShort')[now.getMonth()]}`;
    const time = `${p2(now.getHours())}:${p2(now.getMinutes())}/${p2(now.getSeconds())}`;
    h.text(0, 1, left, { fg: S.hold ? 'r' : S.entry ? 'g' : 'w' });
    h.text(0, 6, `${I.t('brand')} ${counter}`, { fg: 'w' });
    h.right(0, 39 - time.length - 1, date, { fg: 'w' });
    h.right(0, 39, time, { fg: 'y' });
    render(h, rowEls, 0, 0);
  }

  /* ---------- showing pages ---------- */

  function showSub() {
    const p = S.subs[S.sub];
    if (!p) return;
    render(p, rowEls, 1, ROWS - 1);
  }

  function setSub(i) {
    if (S.subs.length < 2) return;
    S.sub = (i + S.subs.length) % S.subs.length;
    showSub();
    scheduleRotate();
  }

  function scheduleRotate() {
    clearTimeout(rotateTimer);
    if (S.subs.length > 1 && !S.hold) rotateTimer = setTimeout(() => setSub(S.sub + 1), 12000);
  }

  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    const secs = S.result && S.result.refresh;
    if (secs && !S.hold) refreshTimer = setTimeout(refresh, secs * 1000);
  }

  async function build(num) {
    const def = PAGES[num];
    if (!def) return notFound(num);
    try {
      return await def.build(S.ctx);
    } catch (e) {
      console.error(e);
      return errorPage(num, e);
    }
  }

  function apply(num, result, keepSub) {
    S.cur = num;
    S.result = result;
    result.pages.forEach((p) => {
      const items = result.fastext || [];
      items.forEach((it, i) => {
        if (!it) return;
        const link = it.page != null ? it.page : 'a:' + it.act;
        p.text(24, i * 10, Array.from(it.label).slice(0, 9).join(''), { fg: ['r', 'g', 'y', 'c'][i], link });
      });
    });
    S.subs = result.pages;
    S.sub = keepSub ? Math.min(S.sub, S.subs.length - 1) : 0;
    showSub();
    scheduleRotate();
    scheduleRefresh();
  }

  function startRoll(from) {
    stopRoll();
    S.roll = from;
    rollTimer = setInterval(() => {
      S.roll = S.roll >= 899 ? 100 : S.roll + 1;
      drawHeader();
    }, 35);
  }
  function stopRoll() {
    clearInterval(rollTimer);
    rollTimer = null;
  }

  /** Go to a page, with the classic rolling header counter while it "arrives". */
  async function go(num, { push = true, minWait = 450 } = {}) {
    num = Number(num);
    if (!(num >= 100 && num <= 899)) return;
    const token = ++S.nav;
    S.entry = '';
    S.hold = false;
    S.target = num;
    clearTimeout(rotateTimer);
    clearTimeout(refreshTimer);
    startRoll(S.cur || 100);
    if (push && location.hash !== '#' + num) history.pushState(null, '', '#' + num);

    const t0 = Date.now();
    const result = await build(num);
    const wait = (PAGES[num] ? minWait : 1800) - (Date.now() - t0);
    if (wait > 0) await sleep(wait);
    if (token !== S.nav) return;

    stopRoll();
    S.target = null;
    apply(num, result, false);
    drawHeader();
    document.title = `${num} ${I.t('brand')}`;
  }

  /** Re-fetch the current page quietly, keeping the subpage. */
  async function refresh() {
    const num = S.cur;
    const token = S.nav;
    const result = await build(num);
    if (token !== S.nav || S.hold || S.target) return;
    apply(num, result, true);
  }

  async function runAction(name) {
    const fn = S.result && S.result.actions && S.result.actions[name];
    if (!fn) return;
    const token = ++S.nav;
    S.target = S.cur;
    startRoll(S.cur);
    try {
      await fn();
    } catch (e) {
      console.error(e);
    }
    if (token !== S.nav) return;
    go(S.cur, { push: false });
  }

  function follow(link) {
    if (!link) return;
    if (link === 'a:lang') toggleLang();
    else if (link.startsWith('a:')) runAction(link.slice(2));
    else go(link);
  }

  function fastext(i) {
    const it = S.result && S.result.fastext && S.result.fastext[i];
    if (!it) return;
    follow(it.page != null ? String(it.page) : 'a:' + it.act);
  }

  function step(dir) {
    const nums = pageNumbers();
    const cur = S.target || S.cur || 100;
    const next = dir > 0 ? nums.find((n) => n > cur) || nums[0] : [...nums].reverse().find((n) => n < cur) || nums[nums.length - 1];
    go(next);
  }

  function digit(d) {
    if (!S.entry && (d === '0' || d === '9')) return; // pages are 100-899
    S.entry += d;
    clearTimeout(entryTimer);
    if (S.entry.length === 3) {
      const n = S.entry;
      S.entry = '';
      go(n);
    } else {
      entryTimer = setTimeout(() => { S.entry = ''; drawHeader(); }, 5000);
      drawHeader();
    }
  }

  function toggleHold() {
    S.hold = !S.hold;
    if (S.hold) {
      clearTimeout(rotateTimer);
      clearTimeout(refreshTimer);
    } else {
      scheduleRotate();
      refresh();
    }
    drawHeader();
  }

  function toggleLang() {
    I.toggle();
    updateLangButton();
    drawHeader();
    if (S.cur) go(S.cur, { push: false, minWait: 300 });
  }

  function updateLangButton() {
    const b = document.querySelector('#remote [data-k="lang"]');
    if (b) b.textContent = I.t('langButton');
  }

  function toggleScanlines() {
    document.body.classList.toggle('no-crt');
    try { localStorage.setItem('crt', document.body.classList.contains('no-crt') ? '0' : '1'); } catch (e) { /* ignore */ }
  }

  /* ---------- input ---------- */

  /** What each remote button does. The keyboard and mouse both go through here. */
  function remoteAction(k) {
    if (/^[0-9]$/.test(k)) digit(k);
    else if (k === 'up') step(1);
    else if (k === 'down') step(-1);
    else if (k === 'prev') setSub(S.sub - 1);
    else if (k === 'next') setSub(S.sub + 1);
    else if (k === 'hold') toggleHold();
    else if (k === 'index') go(100);
    else if (k === 'crt') toggleScanlines();
    else if (k === 'lang') toggleLang();
    else if (k.startsWith('f')) fastext(Number(k.slice(1)));
  }

  /** Press a remote button: it visibly goes down, then its action runs. */
  function press(k) {
    const b = document.querySelector(`#remote button[data-k="${k}"]`);
    if (b) {
      b.classList.remove('pressed');
      void b.offsetWidth; // restart the press animation on repeated presses
      b.classList.add('pressed');
      clearTimeout(b.pressTimer);
      b.pressTimer = setTimeout(() => b.classList.remove('pressed'), 180);
    }
    remoteAction(k);
  }

  /**
   * Keyboard -> remote button. Letters use the physical key (e.code),
   * so they also work on a Cyrillic keyboard layout.
   */
  function keyToRemote(e) {
    const k = e.key;
    const c = e.code;
    if (/^[0-9]$/.test(k)) return k;
    if (k === 'PageUp' || k === '+') return 'up';
    if (k === 'PageDown' || k === '-') return 'down';
    if (c === 'BracketLeft') return 'prev';
    if (c === 'BracketRight') return 'next';
    if (c === 'KeyR' || k === 'F1') return 'f0';
    if (c === 'KeyG' || k === 'F2') return 'f1';
    if (c === 'KeyY' || c === 'KeyZ' || k === 'F3') return 'f2'; // Z: same spot as Y on QWERTZ layouts
    if (c === 'KeyC' || c === 'KeyB' || k === 'F4') return 'f3';
    if (c === 'KeyH') return 'hold';
    if (c === 'KeyS') return 'crt';
    if (c === 'KeyI' || k === 'Home') return 'index';
    if (c === 'KeyL') return 'lang';
    return null;
  }

  /* ---------- moving a highlight over the remote with the arrow keys ---------- */

  const remoteEl = document.getElementById('remote');
  const remoteButtons = () => [...remoteEl.querySelectorAll('button[data-k]')];
  let hl = null; // the highlighted remote button

  function highlight(b) {
    if (hl) hl.classList.remove('hl');
    hl = b;
    if (b) {
      b.classList.add('hl');
      b.focus({ preventScroll: true });
    } else if (remoteEl.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  /** Left/right step through the buttons in order; up/down go to the nearest button in the row above/below. */
  function moveHighlight(dir) {
    const all = remoteButtons();
    if (!hl || !all.includes(hl)) return highlight(all.find((b) => b.dataset.k === '1') || all[0]);
    const i = all.indexOf(hl);
    if (dir === 'left') return highlight(all[(i - 1 + all.length) % all.length]);
    if (dir === 'right') return highlight(all[(i + 1) % all.length]);
    const r = hl.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let best = null;
    let bestScore = Infinity;
    for (const b of all) {
      if (b === hl) continue;
      const q = b.getBoundingClientRect();
      const dy = q.top + q.height / 2 - cy;
      if (dir === 'down' ? dy < r.height / 2 : dy > -r.height / 2) continue;
      const score = Math.abs(dy) * 3 + Math.abs(q.left + q.width / 2 - cx);
      if (score < bestScore) {
        best = b;
        bestScore = score;
      }
    }
    if (best) highlight(best);
  }

  const ARROWS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (ARROWS[e.key]) {
      e.preventDefault();
      moveHighlight(ARROWS[e.key]);
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      // handled here (not by the browser) so a focused button isn't pressed twice
      if (hl) {
        e.preventDefault();
        press(hl.dataset.k);
      }
      return;
    }
    if (e.key === 'Escape') {
      highlight(null);
      return;
    }
    const k = keyToRemote(e);
    if (!k) return;
    e.preventDefault();
    press(k);
  });

  // Tabbing to a button or clicking it moves the highlight there too.
  remoteEl.addEventListener('focusin', (e) => {
    const b = e.target.closest('button[data-k]');
    if (b && b !== hl) {
      if (hl) hl.classList.remove('hl');
      hl = b;
      b.classList.add('hl');
    }
  });

  screen.addEventListener('click', (e) => {
    const a = e.target.closest('[data-link]');
    if (a) follow(a.dataset.link);
  });

  remoteEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]');
    if (b) press(b.dataset.k);
  });

  window.addEventListener('popstate', () => {
    const n = Number(location.hash.slice(1));
    go(n >= 100 && n <= 899 ? n : 100, { push: false });
  });

  /* ---------- sizing ---------- */

  let measure = null;
  function layout() {
    // only the space inside the stage's padding is free for the screen
    const cs = getComputedStyle(stage);
    const availW = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    // 4:3 on wide screens; taller characters on portrait phones.
    const aspect = Math.min(4 / 3, Math.max(0.78, availW / availH));
    let w = Math.min(availW, availH * aspect);
    const rh = Math.max(6, Math.floor(w / aspect / ROWS));
    w = Math.min(availW, Math.round(rh * ROWS * aspect));
    if (!measure) {
      measure = document.createElement('span');
      measure.className = 'measure';
      measure.textContent = '█'.repeat(COLS);
      document.body.appendChild(measure);
    }
    measure.style.fontSize = rh + 'px';
    const natural = measure.getBoundingClientRect().width || rh * 0.6 * COLS;
    screen.style.setProperty('--rh', rh + 'px');
    screen.style.setProperty('--sx', (w / natural).toFixed(5));
    screen.style.width = w + 'px';
    screen.style.height = rh * ROWS + 'px';
  }
  window.addEventListener('resize', layout);

  /* ---------- start ---------- */

  try { if (localStorage.getItem('crt') === '0') document.body.classList.add('no-crt'); } catch (e) { /* ignore */ }
  setInterval(() => { if (!rollTimer) drawHeader(); }, 1000);

  (document.fonts ? document.fonts.load('20px Bedstead') : Promise.resolve()).catch(() => {}).then(() => {
    layout();
    updateLangButton();
    drawHeader();
    const n = Number(location.hash.slice(1));
    go(n >= 100 && n <= 899 ? n : 100, { push: false, minWait: 900 });
  });
})();
