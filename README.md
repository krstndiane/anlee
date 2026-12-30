# Anlee · CAIE Flashcards

Mobile-first, unlimited-hearts flashcard game for Dia Aviles’s Certified Artificial Intelligence Engineer (CAIE) exam prep.

The app ships with 11 decks and 1068 cards from `src/data/all-decks.json`. The original 9 decks and Test-Taker Priorities keep the same card text and order. Card text is bundled verbatim.

## Features

- Home screen in study order with date labels, mastery %, missed-card counts, and a **Focus · Round 1** quick start. **Focus: What to Really Study** sits at the top as the recommended deck.
- High-priority cards show a Priority tag, and mixed decks have a Priority cards drill with Options and Flip
- Bite-sized rounds of 15 cards, full-deck play, and missed-card drills. Each round tile has Options and Flip, and the round header opens Options.
- Tap-to-answer quiz with 4 choices on the original decks, or the card's own 5 exam-style options when a card stores them. Instant feedback, a short explanation when the card has one, and missed cards re-queued in the same round
- `∞` Unlimited Hearts — no lockouts or wait timers
- **← Previous Card** review and a **Cards / Look Back** drawer with tap-to-flip Q&A
- Flip & memorize mode: flip, swipe, previous/next, Got it / Review again, shuffle, search, and star
- Per-deck `localStorage` for mastery, missed cards, stars, streaks, and completed rounds
- Resume where you left off: Continue returns to the last quiz round and card after reloads or closed tabs
- Dark-mode-first UI with a light/dark toggle and a warm orange accent

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default `http://127.0.0.1:5173`).

## Production build

```bash
npm run build
npm run preview
```

`vite.config.ts` uses `base: './'`, so the `dist/` folder can be hosted on GitHub Pages, Vercel, or any static file host.

## Data

Decks live in `src/data/all-decks.json`:

| Deck | Cards |
| --- | ---: |
| Day 1 | 177 |
| Day 2 | 84 |
| Day 3 | 85 |
| Day 4 | 85 |
| Day 5 | 82 |
| Day 6 | 84 |
| Day 7 | 85 |
| Day 8A | 85 |
| Day 8B | 85 |
| Test-Taker Priorities | 120 |
| Focus: What to Really Study | 96 |
| **Total** | **1068** |
