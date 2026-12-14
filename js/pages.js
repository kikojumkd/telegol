/*
 * Page definitions. Each page's build(ctx) returns
 *   { pages: Page[] (subpages), fastext: [4 items], refresh: seconds, actions: {name: fn} }
 * Row 0 (the header) is drawn by app.js; pages draw rows 1-24.
 */
(function () {
  'use strict';

  const { Page, sextant } = window.Teletext;
  const { LEAGUES } = window.Data;
  const D = window.Data;

  const BRAND = 'TELEGOL';

  /* ---------- small helpers ---------- */

  const fit = (s, n) => Array.from(String(s == null ? '' : s)).slice(0, n).join('');
  const padL = (s, n) => String(s == null ? '' : s).padStart(n);
  const RED_CARD = sextant(4 | 16); // narrow lower-left block, like the cards on old teletext

  const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST',
    'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const longDate = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const today = () => D.isoDay(new Date());
  const hhmm = (d) => `${D.pad2(d.getHours())}:${D.pad2(d.getMinutes())}`;

  function titleBand(p, left, right, fg = 'y', bg = 'b') {
    p.bg(1, bg).dh(1);
    p.text(1, 1, fit(left, 30), { fg });
    if (right) p.right(1, 38, right, { fg: 'w' });
  }

  function stampSubpages(pages, row) {
    if (pages.length < 2) return;
    pages.forEach((p, i) => p.right(row, 39, `${i + 1}/${pages.length}`, { fg: 'w' }));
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
  const scoreText = (ev) => (ev.home.score == null || ev.state === 'pre' ? 'v' : `${ev.home.score}-${ev.away.score}`);
  const statusColor = (ev) => (isLive(ev) ? 'g' : ev.state === 'pre' ? 'c' : 'w');

  function scorerLines(ev, side, width) {
    const byName = new Map();
    for (const g of ev.goals.filter((x) => x.side === side)) {
      if (!byName.has(g.name)) byName.set(g.name, []);
      byName.get(g.name).push(g.min + (g.tag === 'pen' ? 'p' : g.tag));
    }
    const lines = [];
    for (const [name, mins] of byName) {
      const m = mins.join(',');
      const room = Math.max(4, width - m.length - 1);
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
        const hn = fit(ev.home.name, 14);
        const an = fit(ev.away.name, 14);
        p.text(r, 0, hn, { fg: 'c' });
        redCards(p, r, Array.from(hn).length, ev.reds.home, 14);
        const sc = scoreText(ev);
        p.text(r, 15 + Math.floor((5 - sc.length) / 2), sc, { fg: isLive(ev) ? 'y' : 'w' });
        p.text(r, 20, an, { fg: 'c' });
        redCards(p, r, 20 + Array.from(an).length, ev.reds.away, 34);
        p.right(r, 39, ev.status, { fg: statusColor(ev) });
        homeLines.forEach((l, i) => p.text(r + 1 + i, 0, l, { fg: 'w' }));
        awayLines.forEach((l, i) => p.text(r + 1 + i, 20, l, { fg: 'w' }));
      },
    };
  }

  /** One-line format: HOME-AWAY score status. */
  function compactRow(p, r, ev) {
    const hn = fit(ev.home.name, 13);
    const an = fit(ev.away.name, 13);
    p.text(r, 0, hn, { fg: 'w' });
    redCards(p, r, Array.from(hn).length, ev.reds.home, 12);
    p.text(r, 13, '-' + an, { fg: 'w' });
    redCards(p, r, 14 + Array.from(an).length, ev.reds.away, 27);
    p.text(r, 28, scoreText(ev), { fg: isLive(ev) ? 'y' : 'c' });
    p.right(r, 39, ev.status, { fg: statusColor(ev) });
  }

  function leagueHeading(L) {
    return {
      h: 1,
      noGap: true,
      headerOnly: true,
      draw(p, r) {
        p.text(r, 0, L.name, { fg: 'g' });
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
      p.text(23, 0, 'LIVE', { fg: 'g', flash: true });
      p.text(23, 5, `updating every ${refresh}s`, { fg: 'w' });
    } else {
      p.text(23, 0, `Updated ${hhmm(new Date())}`, { fg: 'c' });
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
      p.banner(1, BRAND, 'y', 'b');
      p.dh(5).text(5, 1, 'LIVE SCORES FROM ACROSS EUROPE', { fg: 'w' });
      p.text(5, 36, '301', { fg: 'y', link: 301 });

      const left = [
        ['LIVE NOW', 301], ["TODAY'S MATCHES", 302], ['FOOTBALL INDEX', 300],
        ['PREMIER TABLE', 311], ['CHAMPIONS TABLE', 371], ['HELP & KEYS', 199],
      ];
      left.forEach(([name, n], i) => {
        p.text(8 + i, 0, name, { fg: 'c', link: n });
        p.text(8 + i, 16, String(n), { fg: 'w', link: n });
      });
      LEAGUES.forEach((L, i) => {
        p.text(8 + i, 21, L.short, { fg: 'c', link: L.page });
        p.text(8 + i, 37, String(L.page), { fg: 'w', link: L.page });
      });

      const show = (live.length ? live : recent).slice(0, 4);
      if (show.length) {
        p.text(18, 0, live.length ? `IN PLAY NOW (${live.length})` : 'LATEST RESULTS', { fg: 'g' });
        p.text(18, 32, 'MORE', { fg: 'c', link: live.length ? 301 : 302 });
        p.text(18, 37, live.length ? '301' : '302', { fg: 'w', link: live.length ? 301 : 302 });
        show.forEach((ev, i) => compactRow(p, 19 + i, ev));
      }

      p.bg(23, 'b').center(23, `${BRAND}: the beautiful game in text`, { fg: 'y' });
      return {
        pages: [p],
        fastext: [
          { label: 'Live', page: 301 }, { label: 'Today', page: 302 },
          { label: 'Football', page: 300 }, { label: 'Help', page: 199 },
        ],
        refresh: live.length ? 30 : 120,
      };
    },
  };

  // 199 — help
  PAGES[199] = {
    async build() {
      const p = new Page();
      titleBand(p, 'HELP & KEYS', '', 'w', 'r');
      const lines = [
        ['y', 'KEYBOARD'],
        ['w', ' 0-9         type a page number'],
        ['w', ' UP / DOWN   next / previous page'],
        ['w', ' LEFT/RIGHT  previous / next subpage'],
        ['w', ' R G Y C     the coloured fastext keys'],
        ['w', ' H           hold page (stop updates)'],
        ['w', ' S           CRT scanlines on / off'],
        ['w', ' I           index, page 100'],
        ['', ''],
        ['y', 'MOUSE / TOUCH'],
        ['w', ' Click any page number, or use the'],
        ['w', ' remote control under the screen.'],
        ['', ''],
        ['y', 'SCORES'],
        ['w', ' 9p = penalty   82og = own goal'],
        ['w', ' Scores in yellow are live.'],
      ];
      lines.forEach(([fg, t], i) => fg && p.text(4 + i, 1, t, { fg }));
      p.text(20, 2, RED_CARD, { fg: 'r' });
      p.text(20, 4, 'red card', { fg: 'w' });
      p.text(22, 1, 'Data: ESPN public feeds', { fg: 'c' });
      return {
        pages: [p],
        fastext: [
          { label: 'Live', page: 301 }, { label: 'Today', page: 302 },
          { label: 'Football', page: 300 }, { label: 'Index', page: 100 },
        ],
      };
    },
  };

  // 300 — football index
  PAGES[300] = {
    async build() {
      const p = new Page();
      p.banner(1, 'FOOTBALL', 'g', 'b');
      p.text(5, 1, 'LIVE NOW, ALL LEAGUES', { fg: 'c', link: 301 });
      p.text(5, 36, '301', { fg: 'w', link: 301 });
      p.text(6, 1, "TODAY'S MATCHES", { fg: 'c', link: 302 });
      p.text(6, 36, '302', { fg: 'w', link: 302 });

      p.text(8, 1, 'COMPETITION', { fg: 'y' });
      p.text(8, 24, 'SCORES', { fg: 'y' });
      p.text(8, 32, 'TABLE', { fg: 'y' });
      LEAGUES.forEach((L, i) => {
        const r = 10 + i;
        p.text(r, 1, fit(L.name, 23), { fg: 'c', link: L.page });
        p.text(r, 25, String(L.page), { fg: 'w', link: L.page });
        p.text(r, 33, String(L.page + 1), { fg: 'w', link: L.page + 1 });
      });
      p.text(20, 1, 'Scores pages update automatically', { fg: 'g' });
      p.text(21, 1, 'while matches are in play.', { fg: 'g' });
      return {
        pages: [p],
        fastext: [
          { label: 'Live', page: 301 }, { label: 'Today', page: 302 },
          { label: 'Premier', page: 310 }, { label: 'Index', page: 100 },
        ],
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
        subtitle = 'MATCHES IN PLAY';
      } else {
        const upcoming = groups.map((g) => ({ league: g.league, events: g.events.filter((e) => e.state === 'pre') }));
        blocks = compactBlocks(upcoming);
        subtitle = blocks.length ? 'NOTHING IN PLAY - COMING UP TODAY' : 'NO MORE MATCHES TODAY';
      }
      const pages = paginate(blocks, 4, 22, () => {
        const p = new Page();
        titleBand(p, 'LIVE NOW', 'ALL LEAGUES', 'w', 'r');
        p.text(3, 0, subtitle, { fg: anyLive ? 'g' : 'y' });
        footerStatus(p, anyLive, 30);
        return p;
      });
      if (!blocks.length) pages[0].text(5, 0, "See 302 for today's results.", { fg: 'w' }).text(5, 4, '302', { fg: 'c', link: 302 });
      stampSubpages(pages, 3);
      return {
        pages,
        fastext: [
          { label: 'Today', page: 302 }, { label: 'Football', page: 300 },
          { label: 'Premier', page: 310 }, { label: 'Index', page: 100 },
        ],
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
      const sub = offset === 0 ? "TODAY'S MATCHES" : offset === -1 ? "YESTERDAY'S RESULTS" : offset === 1 ? "TOMORROW'S FIXTURES" : 'ALL MATCHES';
      const pages = paginate(blocks, 4, 22, () => {
        const p = new Page();
        titleBand(p, longDate(day), '', 'w', 'b');
        p.text(3, 0, sub, { fg: 'y' });
        footerStatus(p, anyLive, 60);
        return p;
      });
      if (!blocks.length) pages[0].text(5, 0, 'NO MATCHES IN THESE COMPETITIONS', { fg: 'w' });
      stampSubpages(pages, 3);
      return {
        pages,
        fastext: [
          { label: 'Prev day', act: 'prev' }, { label: 'Next day', act: 'next' },
          { label: 'Live', page: 301 }, { label: 'Index', page: 100 },
        ],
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
        const sub = byRound ? `ROUND ${shown}` : shown === today() ? "TODAY'S MATCHES" : longDate(D.parseDay(shown));
        const pages = paginate(sb.events.map(matchBlock), 4, 22, () => {
          const p = new Page();
          titleBand(p, L.name, 'SCORES', L.fg, L.bg);
          p.text(3, 0, sub, { fg: 'g' });
          footerStatus(p, anyLive, 30);
          return p;
        });
        if (!sb.events.length) {
          pages[0].text(5, 0, byRound ? 'NO MATCHES FOUND FOR THIS ROUND' : 'NO MATCHES ON THIS DAY', { fg: 'w' });
          pages[0].text(7, 0, 'Press', { fg: 'w' }).text(7, 6, 'RED', { fg: 'r' }).text(7, 10, 'or', { fg: 'w' })
            .text(7, 13, 'GREEN', { fg: 'g' }).text(7, 19, 'for other matchdays', { fg: 'w' });
        }
        if (byRound && D.SDB_FREE) pages.forEach((p) => p.right(23, 39, 'Free feed: 5 max', { fg: 'm' }));
        stampSubpages(pages, 3);
        const move = (dir) => async () => {
          const c = await D.adjacent(L, shown, dir);
          if (c) cursors[L.code] = c;
        };
        const unit = byRound ? 'rnd' : 'day';
        return {
          pages,
          fastext: [
            { label: `Prev ${unit}`, act: 'prev' }, { label: `Next ${unit}`, act: 'next' },
            { label: 'Table', page: L.page + 1 }, { label: 'Football', page: 300 },
          ],
          refresh: anyLive ? 30 : 120,
          actions: { prev: move(-1), next: move(1) },
        };
      },
    };

    PAGES[L.page + 1] = {
      async build() {
        const { groups, note } = await D.standings(L);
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
                p.text(r, 3, fit(e.name, 15), { fg: zebra });
                p.text(r, 19, `${padL(e.p, 2)} ${padL(e.w, 2)} ${padL(e.d, 2)} ${padL(e.l, 2)} ${padL(e.gd, 4)}`, { fg: 'w' });
                p.text(r, 36, padL(e.pts, 3), { fg: 'y' });
              },
            });
          });
        });
        const pages = paginate(blocks, 4, note ? 22 : 23, () => {
          const p = new Page();
          titleBand(p, L.name, 'TABLE', L.fg, L.bg);
          p.text(3, 0, ' #  TEAM', { fg: 'y' });
          p.text(3, 19, ' P  W  D  L   GD', { fg: 'y' });
          p.text(3, 36, 'PTS', { fg: 'y' });
          if (note) p.text(23, 0, note, { fg: 'm' });
          return p;
        });
        // subpage counter goes in the title band on tables (row 3 is the column header)
        if (pages.length > 1) pages.forEach((p, i) => p.right(1, 38, `TABLE ${i + 1}/${pages.length}`, { fg: "w" }));
        const next = LEAGUES[(idx + 1) % LEAGUES.length];
        return {
          pages,
          fastext: [
            { label: 'Scores', page: L.page }, { label: 'Next tbl', page: next.page + 1 },
            { label: 'Football', page: 300 }, { label: 'Index', page: 100 },
          ],
          refresh: 600,
        };
      },
    };
  });

  /* ---------- special pages ---------- */

  function notFound(num) {
    const p = new Page();
    titleBand(p, `PAGE ${num}`, '', 'w', 'r');
    p.text(5, 1, 'This page is not in transmission.', { fg: 'w' });
    p.text(7, 1, 'Main index', { fg: 'c', link: 100 }).text(7, 16, '100', { fg: 'w', link: 100 });
    p.text(8, 1, 'Football', { fg: 'c', link: 300 }).text(8, 16, '300', { fg: 'w', link: 300 });
    return { pages: [p], fastext: [{ label: 'Index', page: 100 }, { label: 'Football', page: 300 }, { label: 'Live', page: 301 }, { label: 'Help', page: 199 }] };
  }

  function errorPage(num, err) {
    const p = new Page();
    titleBand(p, 'SERVICE INTERRUPTED', '', 'y', 'r');
    p.text(5, 1, `Page ${num} could not be received.`, { fg: 'w' });
    p.text(7, 1, 'Check your connection. The page will', { fg: 'w' });
    p.text(8, 1, 'try again automatically.', { fg: 'w' });
    p.text(10, 1, fit(String((err && err.message) || err), 38), { fg: 'r' });
    return {
      pages: [p],
      fastext: [{ label: 'Index', page: 100 }, { label: 'Football', page: 300 }, { label: 'Live', page: 301 }, { label: 'Help', page: 199 }],
      refresh: 30,
    };
  }

  window.Pages = { PAGES, notFound, errorPage, BRAND };
})();
