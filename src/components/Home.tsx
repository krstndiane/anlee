import { decks, playPath } from '../lib/decks'
import { masteryPercent } from '../lib/storage'
import type { DeckProgress, Theme } from '../types'
import { ThemeToggle } from './ThemeToggle'

type Props = {
  theme: Theme
  progress: Record<string, DeckProgress>
  onToggleTheme: () => void
  onOpenDeck: (deckId: string) => void
}

export function Home({ theme, progress, onToggleTheme, onOpenDeck }: Props) {
  const totalCards = decks.reduce((sum, deck) => sum + deck.cards.length, 0)

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <strong>Anlee</strong>
          <span>CAIE exam prep</span>
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <section className="hero">
        <h1>Unlimited hearts. Bite-sized rounds.</h1>
        <p>
          Dia Aviles · Certified Artificial Intelligence Engineer (CAIE). {decks.length} decks,{' '}
          {totalCards} cards, Gizmo-style tap-to-answer with no lockouts.
        </p>
        <a className="primary-btn" href={playPath('day-1', { kind: 'round', round: 2 })} style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }}>
          Quick start · Day 1 · Round 2
        </a>
      </section>

      <div className="section-label">All decks</div>
      <div className="deck-list">
        {decks.map((deck) => {
          const deckProgress = progress[deck.id]
          const mastery = masteryPercent(deckProgress, deck.cards.length)
          return (
            <button
              key={deck.id}
              className="deck-card"
              type="button"
              onClick={() => onOpenDeck(deck.id)}
            >
              <div className="deck-meta">
                <span className="chip accent">{deck.day}</span>
                <span className="chip">{deck.cards.length} cards</span>
                <span className="chip">{mastery}% mastery</span>
                <span className={`chip ${deckProgress.missed.length ? 'miss' : ''}`}>
                  {deckProgress.missed.length} missed
                </span>
              </div>
              <h2>{deck.deck_title}</h2>
              <div className="muted">{deck.modules}</div>
              <div className="meter" aria-hidden="true">
                <span style={{ width: `${mastery}%` }} />
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
