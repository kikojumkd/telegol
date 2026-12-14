/*
 * Page definitions. Each page's build(ctx) returns
 *   { pages: Page[] (subpages), fastext: [4 items], refresh: seconds, actions: {name: fn} }
 * Row 0 (the header) is drawn by app.js; pages draw rows 1-24.
 * All visible text comes from i18n.js through t().
 */
(function () {
  'use strict';

  const { Page, sextant } = window.Teletext;
  const { LEAGUES } = window.Data;
  const D = window.Data;
  const I = window.I18N;
  const t = I.t;

  /* ---------- small helpers ---------- */

  const len = (s) => Array.from(String(s)).length;
  const fit = (s, n) => Array.from(String(s == null ? '' : s)).slice(0, n).join('');
  const padL = (s, n) => String(s == null ? '' : s).padStart(n);
  const RED_CARD = sextant(4 | 16); // narrow lower-left block, like the cards on old teletext

  const longDate = (d) => `${t('days')[d.getDay()]} ${d.getDate()} ${t('months')[d.getMonth()]}`;
  const today = () => D.isoDay(new Date());
  const hhmm = (d) => `${D.pad2(d.getHours())}:${D.pad2(d.getMinutes())}`;
  const fx = (key, target) => (typeof target === 'number' ? { label: t(key), page: target } : { label: t(key), act: target });

  function titleBand(p, left, right, fg = 'y', bg = 'b') {
    p.bg(1, bg).dh(1);
    p.text(1, 1, fit(left, 30), { fg });
    if (right) p.right(1, 38, right, { fg: 'w' });
  }

  function stampSubpages(pages, row) {
    if (pages.length < 2) return;
    pages.forEach((p, i) => p.right(row, 39, `${i + 1}/${pages.length}`, { fg: 'w' }));
  }

  /** Write [text, colour] pieces one after another, separated by spaces. */
  function segments(p, row, col, parts) {
    let c = col;
    for (const [text, fg] of parts) {
      p.text(row, c, text, { fg });
      c += len(text) + 1;
    }
  }

  /**
   * Lay out blocks ({h, draw(p,row)}) over as many subpages as needed.
   * newPage() returns a fresh Page with the fixed parts already drawn.
   */
  function paginate(blocks, first, last, newPage, gap = 1) {
    const pages = [];
    let p = null;
    let row = first;
    for (const b of blocks) {
      const need = b.h;
      if (!p || (row + need - 1 > last && row !== first)) {
        p = newPage();
        pages.push(p);
        row = first;
      }
      if (b.headerOnly && row + need > last) {
        // don't leave a heading orphaned at the bottom of a page
        p = newPage();
        pages.push(p);
        row = first;
      }
      b.draw(p, row);
      row += need + (b.noGap ? 0 : gap);
    }
    if (!pages.length) pages.push(newPage());
    return pages;
  }

  function redCards(p, row, col, n, maxCol) {
    for (let i = 0; i < Math.min(n, 2) && col + i <= maxCol; i++) p.text(row, col + i, RED_CARD, { fg: 'r' });
  }

  /* ---------- match rendering ---------- */

  const isLive = (ev) => ev.state === 'in';
  const scoreText = (ev) => (ev.home.score == null || ev.state === 'pre' ? t('vs') : `${ev.home.score}-${ev.away.score}`);
  const statusColor = (ev) => (isLive(ev) ? 'g' : ev.state === 'pre' ? 'c' : 'w');
  const statusText = (ev) => I.status(ev.status);

  function scorerLines(ev, side, width) {
    const byName = new Map();
    for (const g of ev.goals.filter((x) => x.side === side)) {
      if (!byName.has(g.name)) byName.set(g.name, []);
      const tag = g.tag === 'pen' ? t('tagPen') : g.tag === 'og' ? t('tagOg') : '';
      byName.get(g.name).push(g.min + tag);
    }
    const lines = [];
    for (const [name, mins] of byName) {
      const m = mins.join(',');
      const room = Math.max(4, width - len(m) - 1);
      lines.push(fit(`${fit(name, room)} ${m}`, width));
    }
    return lines;
  }

  /** Big format with scorers, like the classic football results pages. */
  function matchBlock(ev) {
    const homeLines = scorerLines(ev, 'home', 19);
    const awayLines = scorerLines(ev, 'away', 20);
    const h = 1 + Math.max(homeLines.length, awayLines.length);
    return {
      h,
      draw(p, r) {
        const hn = fit(I.team(ev.home.name), 14);
        const an = fit(I.team(ev.away.name), 14);
        p.text(r, 0, hn, { fg: 'c' });
        redCards(p, r, len(hn), ev.reds.home, 14);
        const sc = scoreText(ev);
        p.text(r, 15 + Math.floor((5 - len(sc)) / 2), sc, { fg: isLive(ev) ? 'y' : 'w' });
        p.text(r, 20, an, { fg: 'c' });
        redCards(p, r, 20 + len(an), ev.reds.away, 34);
        p.right(r, 39, statusText(ev), { fg: statusColor(ev) });
        homeLines.forEach((l, i) => p.text(r + 1 + i, 0, l, { fg: 'w' }));
        awayLines.forEach((l, i) => p.text(r + 1 + i, 20, l, { fg: 'w' }));
      },
    };
  }

  /** One-line format: HOME-AWAY score status. */
  function compactRow(p, r, ev) {
    const hn = fit(I.team(ev.home.name), 13);
    const an = fit(I.team(ev.away.name), 13);
    p.text(r, 0, hn, { fg: 'w' });
    redCards(p, r, len(hn), ev.reds.home, 12);
    p.text(r, 13, '-' + an, { fg: 'w' });
    redCards(p, r, 14 + len(an), ev.reds.away, 27);
    p.text(r, 28, scoreText(ev), { fg: isLive(ev) ? 'y' : 'c' });
    p.right(r, 39, statusText(ev), { fg: statusColor(ev) });
  }

  function leagueHeading(L) {
    return {
      h: 1,
      noGap: true,
      headerOnly: true,
      draw(p, r) {
        p.text(r, 0, fit(I.leagueName(L), 36), { fg: 'g' });
        p.text(r, 37, String(L.page), { fg: 'w', link: L.page });
      },
    };
  }

  function compactBlocks(groups) {
    const blocks = [];
    groups.forEach(({ league, events }) => {
      if (!events.length) return;
      blocks.push(leagueHeading(league));
      events.forEach((ev, i) => {
        blocks.push({ h: 1, noGap: i < events.length - 1, draw: (p, r) => compactRow(p, r, ev) });
      });
    });
    return blocks;
  }

  function footerStatus(p, anyLive, refresh) {
    if (anyLive) {
      const w = t('liveWord');
      p.text(23, 0, w, { fg: 'g', flash: true });
      p.text(23, len(w) + 1, t('updating', refresh), { fg: 'w' });
    } else {
      p.text(23, 0, t('updated', hhmm(new Date())), { fg: 'c' });
    }
  }

  /* ---------- pages ---------- */

  const PAGES = {};

  // 100 — main index
  PAGES[100] = {
    async build() {
      let groups = [];
      try {
        groups = await D.allLeagues(today());
      } catch (e) {
        /* index still works without data */
      }
      const all = groups.flatMap((g) => g.events);
      const live = all.filter(isLive);
      const recent = all.filter((e) => e.state === 'post').reverse();
      const p = new Page();
      p.banner(1, t('brand'), 'y', 'b');
      p.dh(5).text(5, 1, fit(t('headline'), 34), { fg: 'w' });
      p.text(5, 36, '301', { fg: 'y', link: 301 });

      const left = [
        ['liveNow', 301], ['todaysMatches', 302], ['footballIndex', 300],
        ['premierTable', 311], ['championsTable', 371], ['helpKeys', 199],
      ];
      left.forEach(([key, n], i) => {
        p.text(8 + i, 0, fit(t(key), 15), { fg: 'c', link: n });
        p.text(8 + i, 16, String(n), { fg: 'w', link: n });
      });
      // language switch
      p.text(15, 0, t('otherLang'), { fg: 'y', link: 'a:lang' });

      LEAGUES.forEach((L, i) => {
        p.text(8 + i, 21, fit(I.leagueShort(L), 15), { fg: 'c', link: L.page });
        p.text(8 + i, 37, String(L.page), { fg: 'w', link: L.page });
      });

      const show = (live.length ? live : recent).slice(0, 4);
      if (show.length) {
        const more = live.length ? 301 : 302;
        p.text(18, 0, live.length ? t('inPlayNow', live.length) : t('latestResults'), { fg: 'g' });
        p.right(18, 35, t('more'), { fg: 'c', link: more });
        p.text(18, 37, String(more), { fg: 'w', link: more });
        show.forEach((ev, i) => compactRow(p, 19 + i, ev));
      }

      p.bg(23, 'b').center(23, t('slogan'), { fg: 'y' });
      return {
        pages: [p],
        fastext: [fx('fxLive', 301), fx('fxToday', 302), fx('fxFootball', 300), fx('fxHelp', 199)],
        refresh: live.length ? 30 : 120,
      };
    },
  };

  // 199 — help
  PAGES[199] = {
    async build() {
      const p = new Page();
      titleBand(p, t('helpTitle'), '', 'w', 'r');
      const lines = t('helpLines');
      lines.forEach(([fg, text], i) => fg && p.text(4 + i, 1, text, { fg }));
      const r = 4 + lines.length + 1;
      p.text(r, 2, RED_CARD, { fg: 'r' });
      p.text(r, 4, t('redCard'), { fg: 'w' });
      p.text(r + 2, 1, t('dataSources'), { fg: 'c' });
      p.right(r + 2, 38, t('langButton'), { fg: 'y', link: 'a:lang' });
      return {
        pages: [p],
        fastext: [fx('fxLive', 301), fx('fxToday', 302), fx('fxFootball', 300), fx('fxIndex', 100)],
      };
    },
  };

  // 300 — football index
  PAGES[300] = {
    async build() {
      const p = new Page();
      p.banner(1, t('footballBanner'), 'g', 'b');
      p.text(5, 1, t('liveAllLeagues'), { fg: 'c', link: 301 });
      p.text(5, 36, '301', { fg: 'w', link: 301 });
      p.text(6, 1, t('todaysMatches'), { fg: 'c', link: 302 });
      p.text(6, 36, '302', { fg: 'w', link: 302 });

      p.text(8, 1, fit(t('compHdr'), 22), { fg: 'y' });
      p.text(8, 24, t('scoresHdr'), { fg: 'y' });
      p.text(8, 32, t('tableHdr'), { fg: 'y' });
      LEAGUES.forEach((L, i) => {
        const r = 10 + i;
        p.text(r, 1, fit(I.leagueName(L), 23), { fg: 'c', link: L.page });
        p.text(r, 25, String(L.page), { fg: 'w', link: L.page });
        p.text(r, 33, String(L.page + 1), { fg: 'w', link: L.page + 1 });
      });
      p.text(20, 1, t('autoUpdate1'), { fg: 'g' });
      p.text(21, 1, t('autoUpdate2'), { fg: 'g' });
      return {
        pages: [p],
        fastext: [fx('fxLive', 301), fx('fxToday', 302), fx('fxPremier', 310), fx('fxIndex', 100)],
      };
    },
  };

  // 301 — everything in play right now
  PAGES[301] = {
    async build() {
      const groups = await D.allLeagues(today());
      const liveGroups = groups.map((g) => ({ league: g.league, events: g.events.filter(isLive) }));
      const anyLive = liveGroups.some((g) => g.events.length);
      let blocks;
      let subtitle;
      if (anyLive) {
        blocks = compactBlocks(liveGroups);
        subtitle = t('matchesInPlay');
      } else {
        const upcoming = groups.map((g) => ({ league: g.league, events: g.events.filter((e) => e.state === 'pre') }));
        blocks = compactBlocks(upcoming);
        subtitle = blocks.length ? t('nothingInPlay') : t('noMoreToday');
      }
      const pages = paginate(blocks, 4, 22, () => {
        const p = new Page();
        titleBand(p, t('liveTitle'), t('allLeagues'), 'w', 'r');
        p.text(3, 0, subtitle, { fg: anyLive ? 'g' : 'y' });
        footerStatus(p, anyLive, 30);
        return p;
      });
      if (!blocks.length) {
        const s = t('seeToday');
        pages[0].text(5, 0, s, { fg: 'w' });
        const at = Array.from(s).join('').indexOf('302');
        if (at >= 0) pages[0].text(5, len(s.slice(0, at)), '302', { fg: 'c', link: 302 });
      }
      stampSubpages(pages, 3);
      return {
        pages,
        fastext: [fx('fxToday', 302), fx('fxFootball', 300), fx('fxPremier', 310), fx('fxIndex', 100)],
        refresh: 30,
      };
    },
  };

  // 302 — all matches on one day (red/green to change day)
  PAGES[302] = {
    async build(ctx) {
      const offset = ctx.state.todayOffset || 0;
      const day = D.addDays(new Date(), offset);
      const groups = await D.allLeagues(D.isoDay(day));
      const anyLive = groups.some((g) => g.events.some(isLive));
      const blocks = compactBlocks(groups);
      const sub = offset === 0 ? t('todaysMatches') : offset === -1 ? t('yesterday') : offset === 1 ? t('tomorrow') : t('allMatches');
      const pages = paginate(blocks, 4, 22, () => {
        const p = new Page();
        titleBand(p, longDate(day), '', 'w', 'b');
        p.text(3, 0, sub, { fg: 'y' });
        footerStatus(p, anyLive, 60);
        return p;
      });
      if (!blocks.length) pages[0].text(5, 0, t('noMatchesComps'), { fg: 'w' });
      stampSubpages(pages, 3);
      return {
        pages,
        fastext: [fx('fxPrevDay', 'prev'), fx('fxNextDay', 'next'), fx('fxLive', 301), fx('fxIndex', 100)],
        refresh: anyLive ? 60 : 180,
        actions: {
          prev: () => { ctx.state.todayOffset = offset - 1; },
          next: () => { ctx.state.todayOffset = offset + 1; },
        },
      };
    },
  };

  // x0 — league scores, x1 — league table
  LEAGUES.forEach((L, idx) => {
    PAGES[L.page] = {
      async build(ctx) {
        const cursors = (ctx.state.leagueCursor = ctx.state.leagueCursor || {});
        const sb = await D.scoreboard(L, cursors[L.code]);
        const shown = sb.cursor;
        const byRound = sb.kind === 'round';
        const anyLive = sb.events.some(isLive);
        const sub = byRound ? t('round', shown) : shown === today() ? t('todaysMatches') : longDate(D.parseDay(shown));
        const pages = paginate(sb.events.map(matchBlock), 4, 22, () => {
          const p = new Page();
          titleBand(p, I.leagueName(L), t('scoresTitle'), L.fg, L.bg);
          p.text(3, 0, sub, { fg: 'g' });
          footerStatus(p, anyLive, 30);
          return p;
        });
        if (!sb.events.length) {
          pages[0].text(5, 0, byRound ? t('noMatchesRound') : t('noMatchesDay'), { fg: 'w' });
          segments(pages[0], 7, 0, t('pressRedGreen'));
        }
        if (byRound && D.SDB_FREE) pages.forEach((p) => p.right(23, 39, t('freeFeed5'), { fg: 'm' }));
        stampSubpages(pages, 3);
        const move = (dir) => async () => {
          const c = await D.adjacent(L, shown, dir);
          if (c) cursors[L.code] = c;
        };
        return {
          pages,
          fastext: [
            fx(byRound ? 'fxPrevRnd' : 'fxPrevDay', 'prev'), fx(byRound ? 'fxNextRnd' : 'fxNextDay', 'next'),
            fx('fxTable', L.page + 1), fx('fxFootball', 300),
          ],
          refresh: anyLive ? 30 : 120,
          actions: { prev: move(-1), next: move(1) },
        };
      },
    };

    PAGES[L.page + 1] = {
      async build() {
        const { groups, limited } = await D.standings(L);
        const blocks = [];
        const multi = groups.length > 1;
        groups.forEach((g) => {
          if (multi) blocks.push({ h: 1, noGap: true, headerOnly: true, draw: (p, r) => p.text(r, 0, g.name, { fg: 'g' }) });
          g.entries.forEach((e, i) => {
            blocks.push({
              h: 1,
              noGap: true,
              draw(p, r) {
                const zebra = i % 2 ? 'c' : 'w';
                p.text(r, 0, padL(e.rank, 2), { fg: 'w' });
                p.text(r, 3, fit(I.team(e.name), 15), { fg: zebra });
                p.text(r, 19, `${padL(e.p, 2)} ${padL(e.w, 2)} ${padL(e.d, 2)} ${padL(e.l, 2)} ${padL(e.gd, 4)}`, { fg: 'w' });
                p.text(r, 36, padL(e.pts, 3), { fg: 'y' });
              },
            });
          });
        });
        const pages = paginate(blocks, 4, limited ? 22 : 23, () => {
          const p = new Page();
          titleBand(p, I.leagueName(L), t('tableTitle'), L.fg, L.bg);
          p.text(3, 0, t('tableTeam'), { fg: 'y' });
          p.text(3, 19, t('tableCols'), { fg: 'y' });
          p.text(3, 36, t('tablePts'), { fg: 'y' });
          if (limited) p.text(23, 0, t('freeTop5'), { fg: 'm' });
          return p;
        });
        // subpage counter goes in the title band on tables (row 3 is the column header)
        if (pages.length > 1) pages.forEach((p, i) => p.right(1, 38, t('tablePage', i + 1, pages.length), { fg: 'w' }));
        const next = LEAGUES[(idx + 1) % LEAGUES.length];
        return {
          pages,
          fastext: [fx('fxScores', L.page), fx('fxNextTbl', next.page + 1), fx('fxFootball', 300), fx('fxIndex', 100)],
          refresh: 600,
        };
      },
    };
  });

  /* ---------- special pages ---------- */

  const basicFastext = () => [fx('fxIndex', 100), fx('fxFootball', 300), fx('fxLive', 301), fx('fxHelp', 199)];

  function notFound(num) {
    const p = new Page();
    titleBand(p, t('pageN', num), '', 'w', 'r');
    p.text(5, 1, t('notInTransmission'), { fg: 'w' });
    p.text(7, 1, t('mainIndex'), { fg: 'c', link: 100 }).text(7, 16, '100', { fg: 'w', link: 100 });
    p.text(8, 1, t('football'), { fg: 'c', link: 300 }).text(8, 16, '300', { fg: 'w', link: 300 });
    return { pages: [p], fastext: basicFastext() };
  }

  function errorPage(num, err) {
    const p = new Page();
    titleBand(p, t('serviceInterrupted'), '', 'y', 'r');
    p.text(5, 1, t('couldNotReceive', num), { fg: 'w' });
    p.text(7, 1, t('checkConn1'), { fg: 'w' });
    p.text(8, 1, t('checkConn2'), { fg: 'w' });
    p.text(10, 1, fit(String((err && err.message) || err), 38), { fg: 'r' });
    return { pages: [p], fastext: basicFastext(), refresh: 30 };
  }

  window.Pages = { PAGES, notFound, errorPage };
})();
