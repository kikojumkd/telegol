/*
 * Teletext screen engine: a 40x25 character grid with the 8 teletext colours,
 * double-height rows, flashing text, clickable cells and block-mosaic banners.
 */
(function () {
  'use strict';

  const COLS = 40;
  const ROWS = 25;

  class Page {
    constructor() {
      this.rows = [];
      for (let r = 0; r < ROWS; r++) {
        const cells = [];
        for (let c = 0; c < COLS; c++) cells.push({ ch: ' ', fg: 'w', bg: 'k', fl: false, link: null });
        this.rows.push({ dh: false, cells });
      }
    }

    /** Write text at (row, col). opts: fg, bg, flash, link. Text past column 40 is cut off. */
    text(row, col, str, opts = {}) {
      if (row < 0 || row >= ROWS) return this;
      const chars = Array.from(String(str));
      for (let i = 0; i < chars.length; i++) {
        const c = col + i;
        if (c < 0 || c >= COLS) continue;
        const cell = this.rows[row].cells[c];
        cell.ch = chars[i];
        if (opts.fg) cell.fg = opts.fg;
        if (opts.bg) cell.bg = opts.bg;
        cell.fl = !!opts.flash;
        cell.link = opts.link != null ? String(opts.link) : null;
      }
      return this;
    }

    /** Right-align text so it ends at column `endCol` (inclusive). */
    right(row, endCol, str, opts) {
      const len = Array.from(String(str)).length;
      return this.text(row, endCol - len + 1, str, opts);
    }

    center(row, str, opts) {
      const len = Array.from(String(str)).length;
      return this.text(row, Math.max(0, Math.floor((COLS - len) / 2)), str, opts);
    }

    /** Paint a background colour over a row (or part of it). */
    bg(row, color, from = 0, to = COLS - 1) {
      for (let c = from; c <= to; c++) this.rows[row].cells[c].bg = color;
      return this;
    }

    /** Mark a row as double height. The row underneath is hidden, as on a real TV. */
    dh(row) {
      this.rows[row].dh = true;
      return this;
    }

    /** Draw a 3-row block-mosaic banner, horizontally centred unless col is given. */
    banner(row, text, fg, bg, col) {
      const lines = mosaicText(text);
      const width = Array.from(lines[0]).length;
      const start = col != null ? col : Math.floor((COLS - width) / 2);
      for (let i = 0; i < 3; i++) {
        this.bg(row + i, bg);
        this.text(row + i, start, lines[i], { fg });
      }
      return this;
    }

    /** Plain text of a row, handy for tests. */
    rowText(row) {
      return this.rows[row].cells.map((c) => c.ch).join('');
    }
  }

  /* ---------- Block mosaics ---------- */

  // A 2x3 teletext sextant. Bits: 1 top-left, 2 top-right, 4 mid-left, 8 mid-right, 16 bottom-left, 32 bottom-right.
  function sextant(v) {
    if (v === 0) return ' ';
    if (v === 63) return '█';
    if (v === 21) return '▌';
    if (v === 42) return '▐';
    let i = v - 1;
    if (v > 21) i--;
    if (v > 42) i--;
    return String.fromCodePoint(0x1fb00 + i);
  }

  // 5x7 pixel font for mosaic banners.
  const FONT = {
    A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
    D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
    E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
    H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
    K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
    L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
    N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
    O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
    R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
    W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
    X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
    Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
    0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
    1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    2: ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
    3: ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
    4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
    5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
    6: ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
    7: ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
    8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
    9: ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
    '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
    '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
    ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],

    // Cyrillic (Macedonian alphabet). Letters that look like Latin ones are aliased below.
    Б: ['#####', '#....', '#....', '####.', '#...#', '#...#', '####.'],
    Г: ['#####', '#....', '#....', '#....', '#....', '#....', '#....'],
    Д: ['..##.', '.#.#.', '.#.#.', '.#.#.', '.#.#.', '#####', '#...#'],
    Ж: ['#.#.#', '#.#.#', '.###.', '..#..', '.###.', '#.#.#', '#.#.#'],
    З: ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
    И: ['#...#', '#...#', '#..##', '#.#.#', '##..#', '#...#', '#...#'],
    Л: ['..###', '.#..#', '.#..#', '.#..#', '.#..#', '.#..#', '#...#'],
    Љ: ['.##..', '#.#..', '#.#..', '#.###', '#.#.#', '#.#.#', '#.##.'],
    Њ: ['#.#..', '#.#..', '#.#..', '#####', '#.#.#', '#.#.#', '#.##.'],
    П: ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#'],
    У: ['#...#', '#...#', '#...#', '.####', '....#', '#...#', '.###.'],
    Ф: ['..#..', '.###.', '#.#.#', '#.#.#', '#.#.#', '.###.', '..#..'],
    Ц: ['#..#.', '#..#.', '#..#.', '#..#.', '#..#.', '#####', '....#'],
    Ч: ['#...#', '#...#', '#...#', '.####', '....#', '....#', '....#'],
    Џ: ['#...#', '#...#', '#...#', '#...#', '#...#', '#####', '..#..'],
    Ш: ['#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#####'],
  };
  const SAME = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', Ј: 'J', Ѕ: 'S', Ѓ: 'Г', Ќ: 'K' };
  for (const [cyr, lat] of Object.entries(SAME)) FONT[cyr] = FONT[lat];

  /** Render text as 3 rows of sextant characters (each letter = 3 cells wide). */
  function mosaicText(text) {
    const chars = Array.from(String(text).toUpperCase()).map((c) => FONT[c] || FONT[' ']);
    const widthPx = chars.length * 6 - 1; // 1px gap between letters
    const cellsWide = Math.ceil(widthPx / 2);
    const px = (x, y) => {
      // 1px padding on top, glyph rows 1..7
      const gy = y - 1;
      if (gy < 0 || gy > 6) return 0;
      const ci = Math.floor(x / 6);
      const gx = x % 6;
      if (ci >= chars.length || gx > 4) return 0;
      return chars[ci][gy][gx] === '#' ? 1 : 0;
    };
    const out = [];
    for (let r = 0; r < 3; r++) {
      let line = '';
      for (let c = 0; c < cellsWide; c++) {
        const x = c * 2;
        const y = r * 3;
        const v =
          px(x, y) | (px(x + 1, y) << 1) |
          (px(x, y + 1) << 2) | (px(x + 1, y + 1) << 3) |
          (px(x, y + 2) << 4) | (px(x + 1, y + 2) << 5);
        line += sextant(v);
      }
      out.push(line);
    }
    return out;
  }

  /* ---------- Rendering to the DOM ---------- */

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  const esc = (s) => s.replace(/[&<>"]/g, (m) => ESC[m]);

  function rowHTML(row) {
    let html = '';
    let run = '';
    let key = null;
    let attrs = null;
    const flush = () => {
      if (!run) return;
      const cls = ['f-' + attrs.fg];
      if (attrs.bg !== 'k') cls.push('b-' + attrs.bg);
      if (attrs.fl) cls.push('fl');
      if (attrs.link) {
        html += `<a class="${cls.join(' ')} ln" data-link="${esc(attrs.link)}">${esc(run)}</a>`;
      } else {
        html += `<span class="${cls.join(' ')}">${esc(run)}</span>`;
      }
      run = '';
    };
    for (const cell of row.cells) {
      const k = cell.fg + cell.bg + (cell.fl ? 1 : 0) + '|' + (cell.link || '');
      if (k !== key) {
        flush();
        key = k;
        attrs = cell;
      }
      run += cell.ch;
    }
    flush();
    return html;
  }

  /** Render rows [from..to] of a page into an array of row elements. */
  function render(page, rowEls, from = 0, to = ROWS - 1) {
    for (let r = from; r <= to; r++) {
      const el = rowEls[r];
      const row = page.rows[r];
      const hidden = r > 0 && page.rows[r - 1].dh;
      el.className = 'row' + (row.dh ? ' dh' : '') + (hidden ? ' hid' : '');
      el.innerHTML = rowHTML(row);
    }
  }

  window.Teletext = { Page, COLS, ROWS, render, mosaicText, sextant };
})();
