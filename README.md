# TELEGOL

Live football scores and tables in the style of 1990s TV teletext. It is plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Look

The page shows a walnut-veneer colour TV from around 1990 on a sideboard, with a remote beside it. The CRT effects are scanlines, a colour-dot mask, phosphor glow, curved glass and the power-on/off animation. The animations are switched off for people who ask their system for reduced motion. When you change `index.html`, `css/` or `js/`, raise the `?v=` number in `index.html` so browsers fetch the new files.

## Run it

Serve the folder with any static web server, for example:

```sh
npx serve .            # or
python -m http.server
```

Then open the printed URL. Opening `index.html` straight from disk mostly works too, but some browsers block the font when the page is loaded from `file://`.

## Pages

| Page | Content |
|------|---------|
| 100 | Main index, with in-play matches |
| 199 | Help and keys |
| 300 | Football index |
| 301 | Matches in play right now, all leagues |
| 302 | All matches on a day (red/green change the day) |
| x0 | League scores with scorers (red/green change the matchday) |
| x1 | League table |

Leagues: 310 Premier League, 320 Championship, 330 Serie A, 340 La Liga, 350 Ligue 1, 360 Macedonian First League, 370 Champions League, 380 Europa League, 390 Conference League. To add a league, add a line to `LEAGUES` in `js/data.js`.

## Controls

- Digits `0`-`9`: type a page number. You can also click any page number on screen.
- Up/Down: next/previous page. Left/Right: previous/next subpage.
- `R` `G` `Y` `C`: the coloured fastext links on the bottom row.
- `H`: hold the page. `S`: scanlines on/off. `I`: index. `L`: switch between English and Macedonian. `P`: switch the TV off and on.
- The remote control under the screen does the same things.
- URLs like `/#310` link straight to a page. Add `?lang=mk` for the Macedonian version, e.g. `/?lang=mk#360`.

## How it works

- `js/teletext.js`: a 40×25 character screen with the 8 teletext colours, double-height rows, flashing text and block-mosaic banners built from Unicode sextant characters.
- `js/data.js`: reads ESPN's public JSON scoreboard and standings feeds. These need no key and allow browser requests. ESPN does not carry the Macedonian First League, so that league comes from [TheSportsDB](https://www.thesportsdb.com). Its free test key only returns 5 matches per round and the top 5 of the table, with no live minutes or scorers. A paid key in `SPORTSDB_KEY` removes those limits, but anyone can read the key in the page source. Responses are cached for a short time.
- `js/i18n.js`: English and Macedonian (Cyrillic) text, plus Cyrillic names for Macedonian clubs. Other club and player names stay in plain Latin letters in both languages. To add a Macedonian club name, add it to `MK_TEAMS`.
- `js/pages.js`: the page layouts.
- `js/app.js`: navigation, the rolling page counter in the header, subpage rotation and auto refresh. Pages with live matches refresh every 30 seconds.

The font is [Bedstead](https://bjh21.me.uk/bedstead/), a public-domain copy of the SAA5050 teletext character set.

The ESPN feeds are unofficial and may change without notice. If you need a guaranteed source, swap the fetch calls in `js/data.js` for a paid API.

## Live site

https://kikojumkd.github.io/telegol/ (GitHub Pages, deployed from `main`).
