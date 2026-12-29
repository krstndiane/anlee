import {
  ROUND_SIZE,
  indicesForRound,
  highPriorityIndices,
  playPath,
  roundBounds,
  roundCount,
  showPriorityCards,
  studyPath,
} from '../lib/decks'
import { nextUnfinishedRound } from '../lib/session'
import { masteryPercent } from '../lib/storage'
import type { Deck, DeckProgress, SavedSession, Theme } from '../types'
import { ThemeToggle } from './ThemeToggle'

type Props = {
  deck: Deck
  progress: DeckProgress
  theme: Theme
  session: SavedSession | null
  onToggleTheme: () => void
  onBack: () => void
}

export function DeckScreen({ deck, progress, theme, session, onToggleTheme, onBack }: Props) {
  const mastery = masteryPercent(progress, deck.cards.length)
  const rounds = roundCount(deck.cards.length)
  const inProgressRound =
    session && session.deckId === deck.id && session.scope.kind === 'round' ? session.scope.round : null
  const nextRound = inProgressRound ?? nextUnfinishedRound(progress, deck.cards.length)
  const priorityCount = highPriorityIndices(deck).length
  const priorityAvailable = showPriorityCards(deck)

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="back-link" type="button" onClick={onBack}>
          ← All decks
        </button>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <section className="panel">
        <div className="badge-row">
          <span className="chip accent">{deck.day}</span>
          <span className="chip">{deck.cards.length} cards</span>
        </div>
        <h1>{deck.deck_title}</h1>
        <p className="muted">{deck.modules}</p>
        <div className="stats-grid">
          <div className="stat">
            <b>{mastery}%</b>
            <span>Mastery</span>
          </div>
          <div className="stat">
            <b>{progress.missed.length}</b>
            <span>Missed</span>
          </div>
          <div className="stat">
            <b>{progress.bestStreak}</b>
            <span>Best streak</span>
          </div>
        </div>
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${mastery}%` }} />
        </div>
      </section>

      <div className="row" style={{ marginBottom: 10 }}>
        <a className="primary-btn" href={playPath(deck.id, { kind: 'all' })} style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }}>
          Play full deck
        </a>
      </div>
      <div className="row" style={{ marginBottom: 10 }}>
        <a
          className="ghost-btn"
          href={playPath(deck.id, { kind: 'missed' })}
          style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }}
        >
          Missed drill
        </a>
        <a
          className="ghost-btn"
          href={studyPath(deck.id, { kind: 'all' })}
          style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }}
        >
          Flip & memorize
        </a>
      </div>
      <div className="row">
        <a
          className="ghost-btn"
          href={studyPath(deck.id, { kind: 'starred' })}
          style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }}
        >
          Starred ({progress.starred.length})
        </a>
        <a
          className="ghost-btn"
          href={studyPath(deck.id, { kind: 'missed' })}
          style={{ display: 'grid', placeItems: 'center', textDecoration: 'none' }}
        >
          Review missed
        </a>
      </div>
      {priorityAvailable ? (
        <div className="panel priority-panel">
          <strong>Priority cards · {priorityCount}</strong>
          <div className="round-actions">
            <a className="round-options-btn" href={playPath(deck.id, { kind: 'priority' })}>
              Options
            </a>
            <a className="round-flip-btn" href={studyPath(deck.id, { kind: 'priority' })}>
              Flip
            </a>
          </div>
        </div>
      ) : null}

      <div className="section-label">Rounds of {ROUND_SIZE}</div>
      <div className="round-grid">
        {Array.from({ length: rounds }, (_, i) => {
          const round = i + 1
          const { start, end } = roundBounds(deck.cards.length, round)
          const key = `round-${round}`
          const done = progress.completedRounds.includes(key)
          const next = !done && round === nextRound
          const masteredInRound = indicesForRound(deck.cards.length, round).filter((index) =>
            progress.mastered.includes(index),
          ).length
          return (
            <div key={round} className={`panel round-tile ${next ? 'next-round' : ''}`}>
              <a
                className={`round-play ${done ? 'done' : ''} ${next ? 'next' : ''}`}
                href={playPath(deck.id, { kind: 'round', round })}
                aria-label={`Open Options quiz for Round ${round}, cards ${start + 1} to ${end}`}
              >
                <strong>
                  Round {round}
                  {done ? ' ✓' : next ? ' · Next' : ''}
                </strong>
                <span>
                  Cards {start + 1}–{end} · {masteredInRound}/{end - start} mastered
                </span>
              </a>
              <div className="round-actions">
                <a
                  className="round-options-btn"
                  href={playPath(deck.id, { kind: 'round', round })}
                >
                  Options
                </a>
                <a
                  className="round-flip-btn"
                  href={studyPath(deck.id, { kind: 'round', round })}
                >
                  Flip
                </a>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
