import { dateLabelFor, decks, FOCUS_DECK_ID, playPath, studyDecks } from '../lib/decks'
import { lastPlayedLabel, sessionLabel } from '../lib/session'
import { masteryPercent } from '../lib/storage'
import type { DeckProgress, SavedSession, Theme } from '../types'
import { ThemeToggle } from './ThemeToggle'

type Props = {
  theme: Theme
  progress: Record<string, DeckProgress>
  session: SavedSession | null
  onToggleTheme: () => void
  onOpenDeck: (deckId: string) => void
  onContinue: () => void
  onStartFresh: () => void
}

export function Home({
  theme,
  progress,
  session,
  onToggleTheme,
  onOpenDeck,
  onContinue,
  onStartFresh,
}: Props) {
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

      {session ? (
        <section className="hero continue-hero">
          <div className="kicker">Pick up where you left off</div>
          <button className="primary-btn" type="button" onClick={onContinue}>
            {sessionLabel(session)}
          </button>
          <button className="ghost-btn start-fresh" type="button" onClick={onStartFresh}>
            Start fresh
          </button>
        </section>
      ) : null}

      <section className="hero">
        <h1>Unlimited hearts. Bite-sized rounds.</h1>
        <p>
          Dia Aviles · Certified Artificial Intelligence Engineer (CAIE). {decks.length} decks,{' '}
          {totalCards} cards, Gizmo-style tap-to-answer with no lockouts.
        </p>
        <a className="primary-btn" href={playPath(FOCUS_DECK_ID, { kind: 'round', round: 1 })} style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }}>
          Quick start · Focus · Round 1
        </a>
      </section>

      <div className="section-label">All decks</div>
      <div className="deck-list">
        {studyDecks().map((deck) => {
          const deckProgress = progress[deck.id]
          const mastery = masteryPercent(deckProgress, deck.cards.length)
          const dateLabel = dateLabelFor(deck.id)
          return (
            <button
              key={deck.id}
              className={`deck-card ${deck.id === FOCUS_DECK_ID ? 'focus-deck' : ''}`}
              type="button"
              onClick={() => onOpenDeck(deck.id)}
            >
              <div className="deck-meta">
                <span className="chip accent">{deck.day}</span>
                {deck.id === FOCUS_DECK_ID ? <span className="chip accent">Recommended focus</span> : null}
                {dateLabel ? <span className="chip date-chip">{dateLabel}</span> : null}
                <span className="chip">{deck.cards.length} cards</span>
                <span className="chip">{mastery}% mastery</span>
                <span className={`chip ${deckProgress.missed.length ? 'miss' : ''}`}>
                  {deckProgress.missed.length} missed
                </span>
                {deckProgress.lastPlayed ? (
                  <span className="chip accent">{lastPlayedLabel(deckProgress.lastPlayed)}</span>
                ) : null}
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
