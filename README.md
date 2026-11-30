# Brain Sparks — gentle daily brain games

A static, senior-friendly brain-training site (plain HTML/CSS/JS, no build step, no backend, no login).

## Games
| Category | Game | What it is |
|---|---|---|
| Memory | **Pair Up** | Peek at the cards, then find matching picture pairs. 3 rounds; 4 → 10 pairs. |
| Words | **Word Wise** | 10 questions: pick a word's meaning (or the word for a meaning). 75 words in 3 tiers. |
| Math | **Number Nimble** | 12 mental-math questions, 4 big answer buttons, 6 levels (simple sums → percentages). |
| Focus | **Odd One Out** | 15 rounds: tap the one symbol that differs (b/d, 6/9…). Grid grows as you speed up. |
| Reading | **Story Time** | 2 short original stories, 3 questions each; the story can be reopened while answering. |

No visible countdowns anywhere. Difficulty adapts within a game and carries over to the next session by at most one step.
Best scores, a daily streak, today's progress, text size, name and sound (off by default) are kept in `localStorage`.

## Run locally
```
python3 -m http.server 8765   # then open http://localhost:8765
```

## Deploy (Netlify)
Publish directory is the repo root (see `netlify.toml`); no build command. When you change files, bump `VERSION` in `sw.js` so installed copies update.

## Tests
`tests/smoke-test.mjs` is a Playwright script that plays every game at 390×844 , saves screenshots, and prints any console or network errors (exit code 1 if any)
(needs `npm i playwright` and the server running on port 8765).
