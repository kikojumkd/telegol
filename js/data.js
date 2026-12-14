/*
 * Data layer. Two free sources, both CORS-enabled so the site can stay static:
 *  - ESPN's public JSON feeds (no key): live scores, scorers, red cards, tables.
 *  - TheSportsDB (free test key) for leagues ESPN doesn't carry. The free key is
 *    limited (5 matches per round, top 5 of the table, no live minutes); put a
 *    premium key in SPORTSDB_KEY to lift that.
 * Everything is turned into the same small plain objects for pages.js.
 */
(function () {
  'use strict';

  const ESPN = 'https://site.api.espn.com/apis';
  const SPORTSDB_KEY = '123';
  const SDB = `https://www.thesportsdb.com/api/v1/json/${SPORTSDB_KEY}`;
  const SDB_FREE = SPORTSDB_KEY === '123';

  // page = scores page, page + 1 = table page. fg/bg are teletext colour letters for the title band.
  const LEAGUES = [
    { src: 'espn', code: 'eng.1', name: 'PREMIER LEAGUE', short: 'PREMIER LGE', page: 310, fg: 'w', bg: 'm' },
    { src: 'espn', code: 'eng.2', name: 'CHAMPIONSHIP', short: 'CHAMPIONSHIP', page: 320, fg: 'b', bg: 'c' },
    { src: 'espn', code: 'ita.1', name: 'SERIE A', short: 'SERIE A', page: 330, fg: 'c', bg: 'b' },
    { src: 'espn', code: 'esp.1', name: 'LA LIGA', short: 'LA LIGA', page: 340, fg: 'y', bg: 'r' },
    { src: 'espn', code: 'fra.1', name: 'LIGUE 1', short: 'LIGUE 1', page: 350, fg: 'w', bg: 'b' },
    { src: 'sdb', code: 'mkd.1', id: 4652, name: 'MACEDONIAN FIRST LEAGUE', short: 'MACEDONIA 1', page: 360, fg: 'y', bg: 'r' },
    { src: 'espn', code: 'uefa.champions', name: 'CHAMPIONS LEAGUE', short: 'CHAMPIONS L', page: 370, fg: 'y', bg: 'b' },
    { src: 'espn', code: 'uefa.europa', name: 'EUROPA LEAGUE', short: 'EUROPA L', page: 380, fg: 'y', bg: 'm' },
    { src: 'espn', code: 'uefa.europa.conf', name: 'CONFERENCE LEAGUE', short: 'CONFERENCE L', page: 390, fg: 'w', bg: 'g' },
  ];

  const cache = new Map();

  function getJSON(url, ttlMs) {
    const hit = cache.get(url);
    if (hit && Date.now() - hit.t < ttlMs) return hit.p;
    const p = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const text = await r.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error(/1015/.test(text) ? 'Rate limited, try later' : 'Bad data from feed');
      }
    });
    cache.set(url, { t: Date.now(), p });
    p.catch(() => cache.delete(url));
    return p;
  }

  /* ---------- date helpers ---------- */

  const pad2 = (n) => String(n).padStart(2, '0');
  const isoDay = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const parseDay = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const kickoff = (d) => `${pad2(d.getHours())}.${pad2(d.getMinutes())}`;
  const minute = (s) => String(s || '').replace(/'/g, '').trim();

  /* ---------- English-only letters ---------- */

  // Names arrive with accents (Š, Ë, Ø, É...) and occasionally in Cyrillic.
  // For now the screen shows plain A-Z only, so everything is folded to ASCII.
  const SPECIAL = {
    Ø: 'O', ø: 'o', Æ: 'AE', æ: 'ae', Œ: 'OE', œ: 'oe', ß: 'ss', Đ: 'D', đ: 'd', Ð: 'D', ð: 'd',
    Ł: 'L', ł: 'l', Þ: 'TH', þ: 'th', ı: 'i', Ħ: 'H', ħ: 'h', '’': "'", '‘': "'", '´': "'", '–': '-', '—': '-',
  };
  const CYR = {
    А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Ѓ: 'GJ', Ђ: 'DJ', Е: 'E', Ё: 'E', Ж: 'ZH', З: 'Z', Ѕ: 'DZ', И: 'I',
    Й: 'J', Ј: 'J', К: 'K', Л: 'L', Љ: 'LJ', М: 'M', Н: 'N', Њ: 'NJ', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T',
    Ќ: 'KJ', Ћ: 'C', У: 'U', Ф: 'F', Х: 'H', Ц: 'C', Ч: 'CH', Џ: 'DZ', Ш: 'SH', Щ: 'SHT', Ъ: '', Ы: 'Y',
    Ь: '', Э: 'E', Ю: 'YU', Я: 'YA', Є: 'YE', І: 'I', Ї: 'YI', Ґ: 'G',
  };
  function ascii(s) {
    let out = '';
    for (const ch of String(s == null ? '' : s)) {
      if (SPECIAL[ch] != null) { out += SPECIAL[ch]; continue; }
      const up = ch.toUpperCase();
      if (CYR[up] != null) {
        const t = CYR[up];
        out += ch === up ? t : t.toLowerCase();
        continue;
      }
      out += ch;
    }
    return out.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, '');
  }
  const NAME = (s) => ascii(s).toUpperCase();

  /* ================= ESPN ================= */

  const STATUS = {
    STATUS_FULL_TIME: 'FT',
    STATUS_FINAL: 'FT',
    STATUS_FINAL_AET: 'AET',
    STATUS_FINAL_PEN: 'PEN',
    STATUS_HALFTIME: 'HT',
    STATUS_POSTPONED: 'PST',
    STATUS_CANCELED: 'CAN',
    STATUS_ABANDONED: 'ABD',
    STATUS_SUSPENDED: 'SUS',
    STATUS_DELAYED: 'DEL',
    STATUS_END_OF_REGULATION: 'ET',
    STATUS_END_OF_EXTRATIME: 'PEN',
    STATUS_SHOOTOUT: 'PEN',
  };

  const surname = (a) => {
    const n = (a && (a.shortName || a.displayName)) || '?';
    return ascii(n).replace(/^([A-Z]\.\s*)+/, '');
  };

  function espnTeam(c) {
    return {
      id: c.team.id,
      name: NAME(c.team.shortDisplayName || c.team.displayName || c.team.name),
      score: c.score != null && c.score !== '' ? String(c.score) : null,
    };
  }

  function espnEvent(e) {
    const c = e.competitions[0];
    const st = c.status || e.status;
    const type = st.type || {};
    const home = espnTeam(c.competitors.find((x) => x.homeAway === 'home') || c.competitors[0]);
    const away = espnTeam(c.competitors.find((x) => x.homeAway === 'away') || c.competitors[1]);
    const date = new Date(e.date);
    const state = type.state; // pre | in | post

    let status;
    if (STATUS[type.name]) status = STATUS[type.name];
    else if (state === 'pre') status = kickoff(date);
    else if (state === 'in') status = minute(st.displayClock) + "'";
    else status = (type.shortDetail || 'FT').toUpperCase().slice(0, 4);

    const goals = [];
    const reds = { home: 0, away: 0 };
    for (const d of c.details || []) {
      const side = d.team && d.team.id === home.id ? 'home' : 'away';
      if (d.redCard) reds[side]++;
      if (!d.scoringPlay || d.shootout) continue;
      goals.push({
        side,
        name: surname(d.athletesInvolved && d.athletesInvolved[0]),
        min: minute(d.clock && d.clock.displayValue),
        tag: d.ownGoal ? 'og' : d.penaltyKick ? 'pen' : '',
      });
    }
    return { id: e.id, date, state, status, home, away, goals, reds };
  }

  const espnSort = (d) => (d.events || []).map(espnEvent).sort((a, b) => a.date - b.date);

  const espn = {
    async scoreboard(L, day) {
      let url = `${ESPN}/site/v2/sports/soccer/${L.code}/scoreboard`;
      if (day) url += `?dates=${day.replace(/-/g, '')}`;
      const d = await getJSON(url, 20000);
      const events = espnSort(d);
      let shown = day || (d.day && d.day.date);
      if (!shown && events.length) shown = isoDay(events[0].date);
      return { kind: 'day', cursor: shown || isoDay(new Date()), events };
    },

    dayEvents(L, day) {
      return espn.scoreboard(L, day).then((s) => s.events);
    },

    /** Nearest day before/after `day` with matches. ESPN rejects date ranges, so look month by month. */
    async adjacent(L, day, dir) {
      const base = parseDay(day);
      for (let m = 0; m < 4; m++) {
        const month = new Date(base.getFullYear(), base.getMonth() + dir * m, 1);
        const url = `${ESPN}/site/v2/sports/soccer/${L.code}/scoreboard?limit=500&dates=${month.getFullYear()}${pad2(month.getMonth() + 1)}`;
        const d = await getJSON(url, 300000);
        const days = [...new Set((d.events || []).map((e) => isoDay(new Date(e.date))))]
          .filter((x) => (dir > 0 ? x > day : x < day))
          .sort();
        if (days.length) return dir > 0 ? days[0] : days[days.length - 1];
      }
      return null;
    },

    async standings(L) {
      const d = await getJSON(`${ESPN}/v2/sports/soccer/${L.code}/standings`, 300000);
      const groups = (d.children && d.children.length ? d.children : [d]).map((g) => {
        const entries = ((g.standings && g.standings.entries) || []).map((en) => {
          const s = {};
          for (const x of en.stats || []) s[x.name] = x.displayValue != null ? x.displayValue : x.value;
          return {
            rank: Number(s.rank) || 0,
            name: NAME(en.team.shortDisplayName || en.team.displayName),
            p: s.gamesPlayed, w: s.wins, d: s.ties, l: s.losses, gd: s.pointDifferential, pts: s.points,
          };
        });
        entries.sort((a, b) => a.rank - b.rank);
        return { name: NAME(g.name), entries };
      });
      return { groups, note: '' };
    },
  };

  /* ================= TheSportsDB ================= */

  const SDB_DONE = /^(FT|AET|PEN|AP|Match Finished|After Extra Time|After Penalties)$/i;
  const SDB_NOT_STARTED = /^(NS|Not Started|TBD|)$/i;

  function sdbEvent(e) {
    const ts = e.strTimestamp || `${e.dateEvent}T${e.strTime || '00:00:00'}`;
    const date = new Date(/Z|[+-]\d\d:?\d\d$/.test(ts) ? ts : ts + 'Z');
    const raw = String(e.strStatus || '').trim();
    const hs = e.intHomeScore;
    const as = e.intAwayScore;
    let state;
    let status;
    if (/postpon/i.test(raw)) { state = 'post'; status = 'PST'; }
    else if (/cancel/i.test(raw)) { state = 'post'; status = 'CAN'; }
    else if (/abandon/i.test(raw)) { state = 'post'; status = 'ABD'; }
    else if (SDB_DONE.test(raw)) { state = 'post'; status = /pen|AP/i.test(raw) ? 'PEN' : /AET|Extra/i.test(raw) ? 'AET' : 'FT'; }
    else if (SDB_NOT_STARTED.test(raw) && hs == null) { state = 'pre'; status = kickoff(date); }
    else if (/^HT|Half/i.test(raw)) { state = 'in'; status = 'HT'; }
    else if (hs != null && date < new Date() && !SDB_NOT_STARTED.test(raw)) {
      state = 'in';
      status = e.strProgress ? minute(e.strProgress) + "'" : raw.slice(0, 5).toUpperCase();
    } else if (hs != null) { state = 'post'; status = 'FT'; }
    else { state = 'pre'; status = kickoff(date); }

    return {
      id: e.idEvent,
      date,
      state,
      status,
      home: { id: e.idHomeTeam, name: NAME(e.strHomeTeam), score: hs != null ? String(hs) : null },
      away: { id: e.idAwayTeam, name: NAME(e.strAwayTeam), score: as != null ? String(as) : null },
      goals: [],
      reds: { home: 0, away: 0 },
      round: Number(e.intRound) || null,
    };
  }

  const sdbList = (d) => ((d && d.events) || []).map(sdbEvent).sort((a, b) => a.date - b.date);

  async function sdbSeason(L) {
    const d = await getJSON(`${SDB}/lookupleague.php?id=${L.id}`, 86400000);
    const lg = d.leagues && d.leagues[0];
    return (lg && lg.strCurrentSeason) || '';
  }

  const sdb = {
    /** Round-based: the cursor is a round number. Without one, show the latest played round. */
    async scoreboard(L, round) {
      const season = await sdbSeason(L);
      if (!round) {
        const last = await getJSON(`${SDB}/eventspastleague.php?id=${L.id}`, 120000);
        const ev = last.events && last.events[0];
        round = (ev && Number(ev.intRound)) || 1;
      }
      const d = await getJSON(`${SDB}/eventsround.php?id=${L.id}&r=${round}&s=${encodeURIComponent(season)}`, 60000);
      return { kind: 'round', cursor: round, events: sdbList(d) };
    },

    async dayEvents(L, day) {
      const d = await getJSON(`${SDB}/eventsday.php?d=${day}&l=${L.id}`, 60000);
      return sdbList(d);
    },

    async adjacent(L, round, dir) {
      const r = Number(round) + dir;
      return r >= 1 && r <= 60 ? r : null;
    },

    async standings(L) {
      const season = await sdbSeason(L);
      const d = await getJSON(`${SDB}/lookuptable.php?l=${L.id}&s=${encodeURIComponent(season)}`, 300000);
      const entries = ((d && d.table) || []).map((t) => ({
        rank: Number(t.intRank) || 0,
        name: NAME(t.strTeam),
        p: t.intPlayed, w: t.intWin, d: t.intDraw, l: t.intLoss,
        gd: Number(t.intGoalDifference) > 0 ? '+' + t.intGoalDifference : t.intGoalDifference,
        pts: t.intPoints,
      }));
      entries.sort((a, b) => a.rank - b.rank);
      return { groups: [{ name: '', entries }], note: SDB_FREE ? 'Free data feed: top 5 only' : '' };
    },
  };

  const PROVIDERS = { espn, sdb };
  const prov = (L) => PROVIDERS[L.src];

  /* ---------- public API ---------- */

  /** Matches for a league page. cursor: a day (YYYY-MM-DD) or a round number, depending on the source. */
  const scoreboard = (L, cursor) => prov(L).scoreboard(L, cursor);
  const adjacent = (L, cursor, dir) => prov(L).adjacent(L, cursor, dir);
  const standings = (L) => prov(L).standings(L);

  /** All tracked leagues on one day. Leagues that fail to load are skipped; throws only if all fail. */
  async function allLeagues(day) {
    const results = await Promise.allSettled(LEAGUES.map((L) => prov(L).dayEvents(L, day)));
    if (results.every((r) => r.status === 'rejected')) throw results[0].reason;
    return LEAGUES.map((L, i) => ({
      league: L,
      events: results[i].status === 'fulfilled' ? results[i].value : [],
    }));
  }

  window.Data = {
    LEAGUES, scoreboard, adjacent, allLeagues, standings,
    isoDay, parseDay, addDays, kickoff, pad2, SDB_FREE, ascii,
  };
})();
