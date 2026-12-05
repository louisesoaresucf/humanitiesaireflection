# My Journey with Humanities in the Age of AI

An animated slide deck in an illuminated-manuscript style, built with p5.js. It runs as a static site on GitHub Pages, with no build step.

## Presenting

- → / Space / Enter: next. ← back. Swipe on touch screens.
- Click the seals, cards, waypoints and the closing candle.
- M toggles the music, F goes full screen, N shows speaker notes, and ? shows all the keys.
- `#5` at the end of the address opens slide 5.

Slides 7 and 8 hold playable copies of **Game of Books** and **Manuscript Mission**, in `games/`. While a game has the keyboard, click outside its frame, then press → to go on. A clicker's Page Up / Page Down still changes slides.

## Editing

- Slide content: `js/slides.js`
- The pixel-art traveller on the map and closing slide: `js/engine/heroine.js`
- The embedded-game slides: `js/engine/custom.js`
- To refresh a game after changing it in its own repository, copy its files into `games/gameofbooks/` or `games/manuscriptmission/` again. Game of Books comes from the `claude/sweet-davinci-hs0a58` branch, which is the version the live site serves.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Licences

p5.js is LGPL-2.1 (`js/lib/p5-LICENSE.txt`). The fonts are SIL OFL (`fonts/`). three.js, used by Manuscript Mission, is MIT.
