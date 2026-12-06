# Brain Sparks — gentle daily brain games

A static, senior-friendly brain-training site (plain HTML/CSS/JS, no build step, no backend, no login).

## Games
| Category | Game | What it is |
|---|---|---|
| Memory | **Pair Up** | Peek at the cards, then find matching picture pairs. 3 rounds; 4 → 10 pairs. Pictures (dogs, birds, family things) are in `data/memory-faces.js` + `images/memory/`; a deck picker (Mix it up / Dogs / Birds / Family) shows before each game. |
| Words | **Word Wise** | 10 questions: pick a word's meaning (or the word for a meaning). 75 words in 3 tiers. |
| Math | **Number Nimble** | 12 mental-math questions, 4 big answer buttons, 6 levels (simple sums → percentages). |
| Focus | **Odd One Out** | 15 rounds: tap the one symbol that differs (b/d, 6/9…). Grid grows as you speed up. |
| Reading | **Story Time** | 2 short original stories, 3 questions each; the story can be reopened while answering. |
| Puzzle | **Picture Slide** | Sliding-tile picture puzzle (3×3 → 4×4 → 5×5). Tap a tile in the gap's row or column to slide it (or several). Peek button, goal preview, tile numbers, move counter, "Shuffle again". |

No visible countdowns anywhere. Difficulty adapts within a game and carries over to the next session by at most one step.
Best scores, a daily streak, today's progress, text size, name and sound (off by default) are kept in `localStorage`.

## Adding your own puzzle pictures (Picture Slide)
1. **Prepare each picture:** square (1:1), **1000 × 1000 px** recommended (800–1200 is fine), JPG or WebP,
   under ~200 KB each (JPG quality ~80 is plenty). Non-square pictures are centre-cropped, so keep the subject in the middle.
   Bright, colourful pictures with distinct areas (sky, a building, faces, flowers) are much easier to solve than
   large areas of one colour. Use simple file names: lowercase, no spaces, e.g. `grandkids-beach.jpg`.
2. **Drop the files** into `images/puzzles/`.
3. **List them** in `data/puzzles.js`, one line each:
   `{ file: 'grandkids-beach.jpg', title: 'Beach Day' },`
   Remove the lines (and files) of placeholder pictures you don't want.
4. **Bump `VERSION`** in `sw.js` (e.g. `brain-sparks-v4`) so installed copies download the new pictures.
5. Commit and push. The game picks a picture she hasn't done recently and prefers ones she hasn't solved yet;
   Settings shows a gallery of solved pictures.

The placeholder pictures were drawn with code (`tools/make_placeholder_puzzles.py`), so there are no copyright concerns.
Resize photos in one go with e.g. `mogrify -resize 1000x1000^ -gravity center -extent 1000x1000 -quality 80 *.jpg` (ImageMagick).

## Brain graphic, logo and icons
The home title graphic, top-bar logo, app icons and `favicon.ico` are made from Jon's brain artwork by
`python3 tools/make_brand_assets.py` (needs the original at `tools/brain-source.jpg`, which is kept out of git).
Black is turned transparent so the graphic blends into the page. After regenerating, bump `VERSION` in `sw.js`.

## Background music
`audio/brain-sparks-theme.mp3` loops in the background when **Music** is turned on (top bar or Settings; off by default,
volume slider in Settings, default 25%). It starts on a tap (browser autoplay rules), fades in/out, keeps playing across
screens and pauses when the app is hidden. To swap the track, run
`python3 tools/make_music_loop.py NEW.mp3 audio/brain-sparks-theme.mp3 --start <music start s> --end <before the ending s>`
(it cross-fades the end into the start so it loops smoothly), then bump `VERSION` in `sw.js`.

## Run locally
```
python3 -m http.server 8765   # then open http://localhost:8765
```

## Deploy (Netlify)
Publish directory is the repo root (see `netlify.toml`); no build command. When you change files, bump `VERSION` in `sw.js` so installed copies update.

## Tests
`tests/smoke-test.mjs` is a Playwright script that plays every game at 390×844 , saves screenshots, and prints any console or network errors (exit code 1 if any)
(needs `npm i playwright` and the server running on port 8765).
