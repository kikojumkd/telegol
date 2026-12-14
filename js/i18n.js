/*
 * Languages: English (en) and Macedonian (mk, Cyrillic).
 * Choice order: ?lang= in the URL, then the last choice saved in this browser, then English.
 * Team and player names from the feeds stay in plain Latin letters, except Macedonian clubs,
 * which get their Cyrillic names in the Macedonian version (see MK_TEAMS).
 */
(function () {
  'use strict';

  const STR = {
    en: {
      brand: 'TELEGOL',
      slogan: 'TELEGOL: the beautiful game in text',
      headline: 'LIVE SCORES FROM ACROSS EUROPE',
      liveNow: 'LIVE NOW',
      todaysMatches: "TODAY'S MATCHES",
      footballIndex: 'FOOTBALL INDEX',
      premierTable: 'PREMIER TABLE',
      championsTable: 'CHAMPIONS TABLE',
      helpKeys: 'HELP & KEYS',
      otherLang: 'МАКЕДОНСКИ',
      inPlayNow: (n) => `IN PLAY NOW (${n})`,
      latestResults: 'LATEST RESULTS',
      more: 'MORE',

      fxLive: 'Live', fxToday: 'Today', fxFootball: 'Football', fxHelp: 'Help', fxIndex: 'Index',
      fxPremier: 'Premier', fxPrevDay: 'Prev day', fxNextDay: 'Next day', fxPrevRnd: 'Prev rnd',
      fxNextRnd: 'Next rnd', fxTable: 'Table', fxScores: 'Scores', fxNextTbl: 'Next tbl',

      helpTitle: 'HELP & KEYS',
      helpLines: [
        ['y', 'KEYBOARD'],
        ['w', ' 0-9         type a page number'],
        ['w', ' UP / DOWN   next / previous page'],
        ['w', ' LEFT/RIGHT  previous / next subpage'],
        ['w', ' R G Y C     the coloured fastext keys'],
        ['w', ' H           hold page (stop updates)'],
        ['w', ' S           CRT scanlines on / off'],
        ['w', ' I           index, page 100'],
        ['w', ' L           МАКЕДОНСКИ / English'],
        ['', ''],
        ['y', 'MOUSE / TOUCH'],
        ['w', ' Click any page number, or use the'],
        ['w', ' remote control under the screen.'],
        ['', ''],
        ['y', 'SCORES'],
        ['w', ' 9p = penalty   82og = own goal'],
        ['w', ' Scores in yellow are live.'],
      ],
      redCard: 'red card',
      dataSources: 'Data: ESPN and TheSportsDB',

      footballBanner: 'FOOTBALL',
      liveAllLeagues: 'LIVE NOW, ALL LEAGUES',
      compHdr: 'COMPETITION', scoresHdr: 'SCORES', tableHdr: 'TABLE',
      autoUpdate1: 'Scores pages update automatically',
      autoUpdate2: 'while matches are in play.',

      liveTitle: 'LIVE NOW', allLeagues: 'ALL LEAGUES',
      matchesInPlay: 'MATCHES IN PLAY',
      nothingInPlay: 'NOTHING IN PLAY - COMING UP TODAY',
      noMoreToday: 'NO MORE MATCHES TODAY',
      seeToday: "See 302 for today's results.",

      yesterday: "YESTERDAY'S RESULTS", tomorrow: "TOMORROW'S FIXTURES", allMatches: 'ALL MATCHES',
      noMatchesComps: 'NO MATCHES IN THESE COMPETITIONS',

      round: (n) => `ROUND ${n}`,
      noMatchesRound: 'NO MATCHES FOUND FOR THIS ROUND',
      noMatchesDay: 'NO MATCHES ON THIS DAY',
      pressRedGreen: [['Press', 'w'], ['RED', 'r'], ['or', 'w'], ['GREEN', 'g'], ['for other matchdays', 'w']],
      freeFeed5: 'Free feed: 5 max',
      freeTop5: 'Free data feed: top 5 only',

      liveWord: 'LIVE',
      updating: (s) => `updating every ${s}s`,
      updated: (t) => `Updated ${t}`,

      scoresTitle: 'SCORES', tableTitle: 'TABLE',
      tablePage: (i, n) => `TABLE ${i}/${n}`,
      tableTeam: ' #  TEAM', tableCols: ' P  W  D  L   GD', tablePts: 'PTS',

      pageN: (n) => `PAGE ${n}`,
      notInTransmission: 'This page is not in transmission.',
      mainIndex: 'Main index', football: 'Football',
      serviceInterrupted: 'SERVICE INTERRUPTED',
      couldNotReceive: (n) => `Page ${n} could not be received.`,
      checkConn1: 'Check your connection. The page will',
      checkConn2: 'try again automatically.',

      days: ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
      months: ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST',
        'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'],
      dowShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      monShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],

      status: {},
      tagPen: 'p', tagOg: 'og',
      vs: 'v',
      langButton: 'МК',
    },

    mk: {
      brand: 'ТЕЛЕГОЛ',
      slogan: 'ТЕЛЕГОЛ: фудбалот во текст',
      headline: 'РЕЗУЛТАТИ ВО ЖИВО ОД ЕВРОПА',
      liveNow: 'ВО ЖИВО',
      todaysMatches: 'ДЕНЕШНИ МЕЧЕВИ',
      footballIndex: 'ФУДБАЛ',
      premierTable: 'ТАБЕЛА ПРЕМИЕР',
      championsTable: 'ТАБЕЛА ЛШ',
      helpKeys: 'ПОМОШ',
      otherLang: 'ENGLISH',
      inPlayNow: (n) => `ВО ТЕК (${n})`,
      latestResults: 'ПОСЛЕДНИ РЕЗУЛТАТИ',
      more: 'ПОВЕЌЕ',

      fxLive: 'Во живо', fxToday: 'Денес', fxFootball: 'Фудбал', fxHelp: 'Помош', fxIndex: 'Индекс',
      fxPremier: 'Премиер', fxPrevDay: 'Прет.ден', fxNextDay: 'След.ден', fxPrevRnd: 'Прет.коло',
      fxNextRnd: 'След.коло', fxTable: 'Табела', fxScores: 'Резултати', fxNextTbl: 'След.таб',

      helpTitle: 'ПОМОШ И КОПЧИЊА',
      helpLines: [
        ['y', 'ТАСТАТУРА'],
        ['w', ' 0-9         внеси број на страна'],
        ['w', ' ГОРЕ/ДОЛУ   следна / претходна страна'],
        ['w', ' ЛЕВО/ДЕСНО  прет. / след. подстрана'],
        ['w', ' R G Y C     обоените копчиња'],
        ['w', ' H           задржи ја страната'],
        ['w', ' S           CRT линии вкл. / искл.'],
        ['w', ' I           индекс, страна 100'],
        ['w', ' L           English / МАКЕДОНСКИ'],
        ['', ''],
        ['y', 'ГЛУШЕЦ / ДОПИР'],
        ['w', ' Кликни на кој било број на страна'],
        ['w', ' или користи го управувачот долу.'],
        ['', ''],
        ['y', 'РЕЗУЛТАТИ'],
        ['w', ' 9п = пенал   82аг = автогол'],
        ['w', ' Жолтите резултати се во живо.'],
      ],
      redCard: 'црвен картон',
      dataSources: 'Податоци: ESPN и TheSportsDB',

      footballBanner: 'ФУДБАЛ',
      liveAllLeagues: 'ВО ЖИВО, СИТЕ ЛИГИ',
      compHdr: 'НАТПРЕВАРУВАЊЕ', scoresHdr: 'РЕЗУЛТ', tableHdr: 'ТАБЕЛА',
      autoUpdate1: 'Резултатите се освежуваат сами',
      autoUpdate2: 'додека траат натпреварите.',

      liveTitle: 'ВО ЖИВО', allLeagues: 'СИТЕ ЛИГИ',
      matchesInPlay: 'НАТПРЕВАРИ ВО ТЕК',
      nothingInPlay: 'НИШТО ВО ТЕК - СЛЕДУВА ДЕНЕС',
      noMoreToday: 'НЕМА ПОВЕЌЕ НАТПРЕВАРИ ДЕНЕС',
      seeToday: 'Види 302 за денешните резултати.',

      yesterday: 'ВЧЕРАШНИ РЕЗУЛТАТИ', tomorrow: 'УТРЕШНИ НАТПРЕВАРИ', allMatches: 'СИТЕ НАТПРЕВАРИ',
      noMatchesComps: 'НЕМА НАТПРЕВАРИ ВО ОВИЕ ЛИГИ',

      round: (n) => `${n}. КОЛО`,
      noMatchesRound: 'НЕМА НАТПРЕВАРИ ВО ОВА КОЛО',
      noMatchesDay: 'НЕМА НАТПРЕВАРИ НА ОВОЈ ДЕН',
      pressRedGreen: [['Притисни', 'w'], ['ЦРВЕНО', 'r'], ['или', 'w'], ['ЗЕЛЕНО', 'g'], ['за друго коло', 'w']],
      freeFeed5: 'Бесплатно: макс. 5',
      freeTop5: 'Бесплатни податоци: само топ 5',

      liveWord: 'ВО ЖИВО',
      updating: (s) => `освежување на ${s}с`,
      updated: (t) => `Ажурирано ${t}`,

      scoresTitle: 'РЕЗУЛТАТИ', tableTitle: 'ТАБЕЛА',
      tablePage: (i, n) => `ТАБЕЛА ${i}/${n}`,
      tableTeam: ' #  ТИМ', tableCols: ' О  П  Н  И   ГР', tablePts: 'БОД',

      pageN: (n) => `СТРАНА ${n}`,
      notInTransmission: 'Оваа страна не се емитува.',
      mainIndex: 'Главен индекс', football: 'Фудбал',
      serviceInterrupted: 'ПРЕКИН НА СЕРВИСОТ',
      couldNotReceive: (n) => `Страната ${n} не може да се прими.`,
      checkConn1: 'Проверете ја врската. Страната ќе',
      checkConn2: 'се обиде повторно автоматски.',

      days: ['НЕДЕЛА', 'ПОНЕДЕЛНИК', 'ВТОРНИК', 'СРЕДА', 'ЧЕТВРТОК', 'ПЕТОК', 'САБОТА'],
      months: ['ЈАНУАРИ', 'ФЕВРУАРИ', 'МАРТ', 'АПРИЛ', 'МАЈ', 'ЈУНИ', 'ЈУЛИ', 'АВГУСТ',
        'СЕПТЕМВРИ', 'ОКТОМВРИ', 'НОЕМВРИ', 'ДЕКЕМВРИ'],
      dowShort: ['Нед', 'Пон', 'Вто', 'Сре', 'Чет', 'Пет', 'Саб'],
      monShort: ['Јан', 'Фев', 'Мар', 'Апр', 'Мај', 'Јун', 'Јул', 'Авг', 'Сеп', 'Окт', 'Ное', 'Дек'],

      // match status codes from data.js -> Macedonian (max 4 letters to fit the column)
      status: {
        FT: 'КРАЈ', HT: 'ПВ', AET: 'ПРОД', PEN: 'ПЕН', ET: 'ПРОД', PST: 'ОДЛ', CAN: 'ОТК',
        ABD: 'ПРЕК', SUS: 'ПРЕК', DEL: 'ДОЦН',
      },
      tagPen: 'п', tagOg: 'аг',
      vs: ':',
      langButton: 'EN',
    },
  };

  // League names by data.js code.
  const MK_LEAGUES = {
    'eng.1': ['ПРЕМИЕР ЛИГА', 'ПРЕМИЕР ЛИГА'],
    'eng.2': ['ЧЕМПИОНШИП', 'ЧЕМПИОНШИП'],
    'ita.1': ['СЕРИЈА А', 'СЕРИЈА А'],
    'esp.1': ['ЛА ЛИГА', 'ЛА ЛИГА'],
    'fra.1': ['ЛИГА 1', 'ЛИГА 1'],
    'mkd.1': ['ПРВА МАКЕДОНСКА ЛИГА', 'ПРВА МФЛ'],
    'uefa.champions': ['ЛИГА НА ШАМПИОНИТЕ', 'ЛИГА ШАМПИОНИ'],
    'uefa.europa': ['ЛИГА ЕВРОПА', 'ЛИГА ЕВРОПА'],
    'uefa.europa.conf': ['ЛИГА НА КОНФЕРЕНЦИИ', 'КОНФ. ЛИГА'],
  };

  // Macedonian clubs: plain-Latin feed name -> Cyrillic.
  const MK_TEAMS = {
    VARDAR: 'ВАРДАР', 'VARDAR SKOPJE': 'ВАРДАР',
    SHKENDIJA: 'ШКЕНДИЈА', 'SHKENDIJA 79': 'ШКЕНДИЈА', 'SHKENDIJA TETOVO': 'ШКЕНДИЈА',
    'SHKENDIJA HARACINE': 'ШКЕНДИЈА ХАРАЧИНЕ',
    STRUGA: 'СТРУГА', 'STRUGA TRIM-LUM': 'СТРУГА', 'STRUGA TRIM LUM': 'СТРУГА',
    SILEKS: 'СИЛЕКС', 'SILEKS KRATOVO': 'СИЛЕКС',
    ARSIMI: 'АРСИМИ',
    'BREGALNICA STIP': 'БРЕГАЛНИЦА ШТИП', BREGALNICA: 'БРЕГАЛНИЦА',
    TIKVESH: 'ТИКВЕШ', TIKVES: 'ТИКВЕШ', 'TIKVES KAVADARCI': 'ТИКВЕШ',
    SKOPJE: 'СКОПЈЕ', 'FK SKOPJE': 'СКОПЈЕ',
    BASHKIMI: 'БАШКИМИ', 'BASHKIMI KUMANOVO': 'БАШКИМИ',
    RABOTNICKI: 'РАБОТНИЧКИ', RABOTNICHKI: 'РАБОТНИЧКИ',
    PELISTER: 'ПЕЛИСТЕР', 'PELISTER BITOLA': 'ПЕЛИСТЕР',
    'AKADEMIJA PANDEV': 'АКАДЕМИЈА ПАНДЕВ',
    SHKUPI: 'ШКУПИ', GOSTIVAR: 'ГОСТИВАР', BELASICA: 'БЕЛАСИЦА', RENOVA: 'РЕНОВА',
    'MAKEDONIJA GJORCE PETROV': 'МАКЕДОНИЈА ЃП', 'MAKEDONIJA G.P.': 'МАКЕДОНИЈА ЃП', 'MAKEDONIJA GP': 'МАКЕДОНИЈА ЃП',
    'BRERA STRUMICA': 'БРЕРА СТРУМИЦА', STRUMICA: 'СТРУМИЦА', VOLKOVO: 'ВОЛКОВО', POBEDA: 'ПОБЕДА',
    TETEKS: 'ТЕТЕКС', KOZUF: 'КОЖУФ', 'DETONIT PLACHKOVICA': 'ДЕТОНИТ ПЛАЧКОВИЦА',
  };

  function initialLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q && STR[q]) return q;
      const saved = localStorage.getItem('lang');
      if (saved && STR[saved]) return saved;
    } catch (e) { /* ignore */ }
    return 'en';
  }

  let lang = initialLang();

  function t(key, ...args) {
    const v = STR[lang][key] !== undefined ? STR[lang][key] : STR.en[key];
    return typeof v === 'function' ? v(...args) : v;
  }

  function setLang(l) {
    if (!STR[l]) return;
    lang = l;
    try { localStorage.setItem('lang', l); } catch (e) { /* ignore */ }
    const url = new URL(location.href);
    if (l === 'en') url.searchParams.delete('lang');
    else url.searchParams.set('lang', l);
    history.replaceState(history.state, '', url);
    document.documentElement.lang = l;
  }

  window.I18N = {
    get lang() { return lang; },
    t,
    setLang,
    toggle() { setLang(lang === 'en' ? 'mk' : 'en'); },
    leagueName: (L) => (lang === 'mk' && MK_LEAGUES[L.code] ? MK_LEAGUES[L.code][0] : L.name),
    leagueShort: (L) => (lang === 'mk' && MK_LEAGUES[L.code] ? MK_LEAGUES[L.code][1] : L.short),
    team: (name) => (lang === 'mk' && MK_TEAMS[name]) || name,
    status: (s) => (STR[lang].status && STR[lang].status[s]) || s,
  };
  document.documentElement.lang = lang;
})();
