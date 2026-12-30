import { useEffect, useMemo, useRef, useState } from 'react'
import { highPriorityIndices, indicesForRound, isHighPriority, scopeLabel } from '../lib/decks'
import { shuffle } from '../lib/quiz'
import type { Deck, DeckProgress, FlipSession, StudyScope, Theme } from '../types'
import { LookBackDrawer } from './LookBackDrawer'
import { ThemeToggle } from './ThemeToggle'

type Props = {
  deck: Deck
  scope: StudyScope
  progress: DeckProgress
  theme: Theme
  onToggleTheme: () => void
  onBack: () => void
  onGotIt: (cardIndex: number) => void
  onReviewAgain: (cardIndex: number) => void
  onToggleStar: (cardIndex: number) => void
  resume?: FlipSession | null
  onSessionChange: (session: FlipSession) => void
}

function studyIndices(deck: Deck, scope: StudyScope, progress: DeckProgress): number[] {
  if (scope.kind === 'all') return deck.cards.map((_, index) => index)
  if (scope.kind === 'round') return indicesForRound(deck.cards.length, scope.round)
  if (scope.kind === 'missed') return progress.missed
  if (scope.kind === 'priority') return highPriorityIndices(deck)
  return progress.starred
}

export function StudyScreen({
  deck,
  scope,
  progress,
  theme,
  onToggleTheme,
  onBack,
  onGotIt,
  onReviewAgain,
  onToggleStar,
  resume,
  onSessionChange,
}: Props) {
  const restored = Boolean(resume && resume.order.length > 0)
  const baseIndices = useMemo(
    () => (resume && resume.order.length > 0 ? resume.order : studyIndices(deck, scope, progress)),
    // Freeze the starting list so starring/mastery updates do not reshuffle mid-session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck.id, scope.kind, scope.kind === 'round' ? scope.round : 0],
  )

  const [order, setOrder] = useState<number[]>(() => (restored && resume ? resume.order : baseIndices))
  const [cursor, setCursor] = useState(() => (restored && resume ? resume.cursor : 0))
  const [flipped, setFlipped] = useState(() => (restored && resume ? resume.flipped : false))
  const [query, setQuery] = useState(() => (restored && resume ? resume.query : ''))
  const [lookBack, setLookBack] = useState(false)
  const touchX = useRef<number | null>(null)
  const skipReset = useRef(restored)

  useEffect(() => {
    if (skipReset.current) {
      skipReset.current = false
      return
    }
    setOrder(baseIndices)
    setCursor(0)
    setFlipped(false)
    setQuery('')
  }, [baseIndices])

  useEffect(() => {
    onSessionChange({
      kind: 'flip',
      deckId: deck.id,
      scope,
      order,
      cursor,
      flipped,
      query,
    })
  }, [cursor, deck.id, flipped, onSessionChange, order, query, scope])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return order
    return order.filter((index) => {
      const card = deck.cards[index]
      return (
        card.question.toLowerCase().includes(needle) ||
        card.answer.toLowerCase().includes(needle) ||
        (card.explanation ?? '').toLowerCase().includes(needle) ||
        (card.options ?? []).some((option) => option.toLowerCase().includes(needle))
      )
    })
  }, [deck.cards, order, query])

  const safeCursor = filtered.length === 0 ? 0 : Math.min(cursor, filtered.length - 1)
  const cardIndex = filtered[safeCursor]
  const card = cardIndex !== undefined ? deck.cards[cardIndex] : undefined
  const starred = cardIndex !== undefined && progress.starred.includes(cardIndex)

  function move(delta: number) {
    if (filtered.length === 0) return
    setCursor((current) => (current + delta + filtered.length) % filtered.length)
    setFlipped(false)
  }

  if (baseIndices.length === 0) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <button className="back-link" type="button" onClick={onBack}>
            ← {deck.day}
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </header>
        <div className="empty">
          <h2>Nothing to study here yet</h2>
          <p>Star cards or miss a few in play mode, then come back.</p>
          <button className="primary-btn" type="button" onClick={onBack}>
            Back to deck
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="back-link" type="button" onClick={onBack}>
          ← {deck.day}
        </button>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <div className="badge-row" style={{ marginBottom: 10 }}>
        <span className="chip accent">Flip & memorize</span>
        <span className="chip">{scopeLabel(scope, deck)}</span>
        <span className="chip">
          {filtered.length === 0 ? 0 : safeCursor + 1}/{filtered.length}
        </span>
      </div>

      <input
        className="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setCursor(0)
          setFlipped(false)
        }}
        placeholder="Search cards"
        aria-label="Search cards"
      />

      {card ? (
        <>
          <div
            className="study-card"
            onTouchStart={(event) => {
              touchX.current = event.changedTouches[0]?.clientX ?? null
            }}
            onTouchEnd={(event) => {
              const start = touchX.current
              const end = event.changedTouches[0]?.clientX
              touchX.current = null
              if (start == null || end == null) return
              const delta = end - start
              if (Math.abs(delta) < 40) return
              move(delta < 0 ? 1 : -1)
            }}
          >
            <button
              className={`study-inner ${flipped ? 'flipped' : ''}`}
              type="button"
              onClick={() => setFlipped((value) => !value)}
              style={{ width: '100%', border: 0, padding: 0, background: 'transparent', color: 'inherit' }}
            >
              <div className="study-face">
                <div className="kicker">
                  Question · tap to flip
                  {isHighPriority(card) ? <span className="priority-tag">Priority</span> : null}
                </div>
                <h2 className="question-text">{card.question}</h2>
                {card.options?.length ? (
                  <ol className="study-options">
                    {card.options.map((option) => (
                      <li key={option}>{option}</li>
                    ))}
                  </ol>
                ) : null}
              </div>
              <div className="study-face back">
                <div className="kicker">Answer · tap to flip</div>
                <h2>{card.answer}</h2>
                {card.explanation ? <p className="study-explanation">{card.explanation}</p> : null}
              </div>
            </button>
          </div>

          <div className="study-nav">
            <button className="ghost-btn" type="button" onClick={() => move(-1)}>
              ← Previous
            </button>
            <button className="ghost-btn" type="button" onClick={() => move(1)}>
              Next →
            </button>
          </div>
          <div className="study-nav">
            <button
              className="primary-btn"
              type="button"
              onClick={() => {
                onGotIt(cardIndex)
                move(1)
              }}
            >
              Got it
            </button>
            <button
              className="ghost-btn"
              type="button"
              onClick={() => {
                onReviewAgain(cardIndex)
                move(1)
              }}
            >
              Review again
            </button>
          </div>
          <div className="study-nav">
            <button className="ghost-btn" type="button" onClick={() => onToggleStar(cardIndex)}>
              {starred ? '★ Starred' : '☆ Star card'}
            </button>
            <button
              className="ghost-btn"
              type="button"
              onClick={() => {
                setOrder(shuffle(order))
                setCursor(0)
                setFlipped(false)
              }}
            >
              Shuffle
            </button>
          </div>
          <div className="study-nav">
            <button className="ghost-btn" type="button" onClick={() => setLookBack(true)}>
              Cards / Look Back
            </button>
            <button className="ghost-btn" type="button" onClick={() => setFlipped((value) => !value)}>
              Flip card
            </button>
          </div>
        </>
      ) : (
        <div className="empty">No cards match that search.</div>
      )}

      {lookBack ? (
        <LookBackDrawer
          title={scopeLabel(scope, deck)}
          cards={baseIndices.map((index) => ({ index, card: deck.cards[index] }))}
          onClose={() => setLookBack(false)}
        />
      ) : null}
    </div>
  )
}
