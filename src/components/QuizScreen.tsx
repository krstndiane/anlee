import { useEffect, useMemo, useRef, useState } from 'react'
import { highPriorityIndices, indicesForRound, isHighPriority, scopeKey, scopeLabel } from '../lib/decks'
import { buildChoices, indicesForPlay, shuffle } from '../lib/quiz'
import type { Deck, DeckProgress, HistoryItem, PlayScope, PlaySession, QuizChoice, Theme } from '../types'
import { LookBackDrawer } from './LookBackDrawer'
import { ThemeToggle } from './ThemeToggle'

type Props = {
  deck: Deck
  scope: PlayScope
  progress: DeckProgress
  theme: Theme
  onToggleTheme: () => void
  onBack: () => void
  onAnswer: (cardIndex: number, correct: boolean) => void
  onComplete: (scopeId: string) => void
  resume?: PlaySession | null
  onSessionChange: (session: PlaySession) => void
}

export function QuizScreen({
  deck,
  scope,
  progress,
  theme,
  onToggleTheme,
  onBack,
  onAnswer,
  onComplete,
  resume,
  onSessionChange,
}: Props) {
  const restored = Boolean(resume && resume.sessionCards.length > 0)
  const sessionCards = useMemo(() => {
    if (resume && resume.sessionCards.length > 0) return resume.sessionCards
    const indices = indicesForPlay(
      deck.cards.length,
      progress.missed,
      scope,
      indicesForRound,
      highPriorityIndices(deck),
    )
    return shuffle(indices)
    // Intentionally freeze the starting missed set for this session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck.id, scopeKey(scope)])

  const [queue, setQueue] = useState<number[]>(() => (restored && resume ? resume.queue : sessionCards))
  const [choices, setChoices] = useState<QuizChoice[]>(() => {
    if (restored && resume) return resume.choices
    return sessionCards[0] !== undefined ? buildChoices(deck.cards, sessionCards[0]) : []
  })
  const [selected, setSelected] = useState<string | null>(() => (restored && resume ? resume.selected : null))
  const [history, setHistory] = useState<HistoryItem[]>(() => (restored && resume ? resume.history : []))
  const [reviewOffset, setReviewOffset] = useState(() => (restored && resume ? resume.reviewOffset : 0))
  const [lookBack, setLookBack] = useState(false)
  const [correctOnce, setCorrectOnce] = useState<number[]>(() => (restored && resume ? resume.correctOnce : []))
  const [sessionMisses, setSessionMisses] = useState(() => (restored && resume ? resume.sessionMisses : 0))
  const [done, setDone] = useState(() => (restored && resume ? resume.done : sessionCards.length === 0))
  const correctChoiceRef = useRef<HTMLButtonElement | null>(null)
  const explanationRef = useRef<HTMLElement | null>(null)
  const skipReset = useRef(restored)

  const currentIndex = queue[0]
  const reviewing = reviewOffset > 0
  const reviewItem = reviewing ? history[history.length - reviewOffset] : null
  const uniqueTotal = sessionCards.length
  const uniqueDone = correctOnce.length
  const progressPct = uniqueTotal === 0 ? 0 : Math.round((uniqueDone / uniqueTotal) * 100)

  useEffect(() => {
    if (skipReset.current) {
      skipReset.current = false
      return
    }
    setQueue(sessionCards)
    setChoices(sessionCards[0] !== undefined ? buildChoices(deck.cards, sessionCards[0]) : [])
    setSelected(null)
    setHistory([])
    setReviewOffset(0)
    setLookBack(false)
    setCorrectOnce([])
    setSessionMisses(0)
    setDone(sessionCards.length === 0)
  }, [deck.cards, sessionCards])

  useEffect(() => {
    if (!selected || reviewing) return
    const target = explanationRef.current ?? correctChoiceRef.current
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selected, reviewing])

  useEffect(() => {
    onSessionChange({
      kind: 'play',
      deckId: deck.id,
      scope,
      sessionCards,
      queue,
      choices,
      selected,
      history,
      reviewOffset,
      correctOnce,
      sessionMisses,
      streak: progress.streak,
      done,
    })
  }, [
    choices,
    correctOnce,
    deck.id,
    done,
    history,
    onSessionChange,
    progress.streak,
    queue,
    reviewOffset,
    scope,
    selected,
    sessionCards,
    sessionMisses,
  ])

  function goNext(nextQueue: number[]) {
    setSelected(null)
    setReviewOffset(0)
    if (nextQueue.length === 0) {
      setDone(true)
      onComplete(scopeKey(scope))
      return
    }
    setQueue(nextQueue)
    setChoices(buildChoices(deck.cards, nextQueue[0]))
  }

  function handleChoice(choice: QuizChoice) {
    if (selected || currentIndex === undefined || reviewing) return
    const card = deck.cards[currentIndex]
    setSelected(choice.text)
    onAnswer(currentIndex, choice.correct)
    setHistory((prev) => [
      ...prev,
      {
        cardIndex: currentIndex,
        question: card.question,
        answer: card.answer,
        choices,
        selected: choice.text,
        wasCorrect: choice.correct,
      },
    ])
    if (choice.correct) {
      setCorrectOnce((prev) => (prev.includes(currentIndex) ? prev : [...prev, currentIndex]))
    } else {
      setSessionMisses((count) => count + 1)
    }
  }

  function handleContinue() {
    if (!selected || currentIndex === undefined) return
    const wasCorrect = choices.find((choice) => choice.text === selected)?.correct ?? false
    const rest = queue.slice(1)
    const nextQueue = wasCorrect ? rest : [...rest, currentIndex]
    goNext(nextQueue)
  }

  if (sessionCards.length === 0) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <button className="back-link" type="button" onClick={onBack}>
            ← {deck.day}
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </header>
        <div className="complete-card">
          <h2>No missed cards</h2>
          <p className="muted">This deck has a clean missed list. Play a round to keep practicing.</p>
          <button className="primary-btn" type="button" onClick={onBack}>
            Back to deck
          </button>
        </div>
      </div>
    )
  }

  if (done) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <button className="back-link" type="button" onClick={onBack}>
            ← {deck.day}
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </header>
        <div className="complete-card">
          <div className="hearts" style={{ margin: '0 auto 12px' }}>
            ∞ Unlimited Hearts
          </div>
          <h2>Round complete</h2>
          <p className="muted">
            {scopeLabel(scope, deck)}. {uniqueTotal} cards cleared
            {sessionMisses ? ` after ${sessionMisses} miss${sessionMisses === 1 ? '' : 'es'}` : ' with no misses'}.
          </p>
          <div className="stats-grid">
            <div className="stat">
              <b>{progress.streak}</b>
              <span>Streak</span>
            </div>
            <div className="stat">
              <b>{progress.bestStreak}</b>
              <span>Best</span>
            </div>
            <div className="stat">
              <b>{progress.missed.length}</b>
              <span>Still missed</span>
            </div>
          </div>
          <button className="primary-btn" type="button" onClick={onBack}>
            Back to deck
          </button>
        </div>
      </div>
    )
  }

  const shownCard = deck.cards[reviewItem ? reviewItem.cardIndex : currentIndex]
  const shownQuestion = reviewItem ? reviewItem.question : deck.cards[currentIndex].question
  const shownChoices = reviewItem ? reviewItem.choices : choices
  const shownSelected = reviewItem ? reviewItem.selected : selected
  const cardNumber = reviewItem ? reviewItem.cardIndex + 1 : currentIndex + 1

  return (
    <div className="app-shell play-shell">
      <header className="play-header">
        <button className="back-link" type="button" onClick={onBack}>
          ← {deck.day}
        </button>
        <div className="hearts" aria-label="Unlimited hearts">
          ∞ Unlimited Hearts
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <div className="badge-row" style={{ marginBottom: 8 }}>
        <span className="chip accent">Streak {progress.streak}</span>
        <span className="chip">Best {progress.bestStreak}</span>
        <span className="chip">{scopeLabel(scope, deck)}</span>
      </div>

      <div className="meter" aria-hidden="true">
        <span style={{ width: `${progressPct}%` }} />
      </div>
      <div className="progress-copy">
        <span>
          {uniqueDone}/{uniqueTotal} cleared
        </span>
        <span>
          {reviewing ? 'Looking back' : `${queue.length} left in queue`}
        </span>
      </div>

      <section className="question-card">
        <div className="kicker">
          {reviewing ? 'Previous card' : 'Question'} · Card {cardNumber}
          {isHighPriority(shownCard) ? <span className="priority-tag">Priority</span> : null}
        </div>
        <h2 className="question-text">{shownQuestion}</h2>
      </section>

      <div className="choices">
        {shownChoices.map((choice) => {
          const revealed = Boolean(shownSelected)
          let state = ''
          if (revealed && choice.correct) state = 'correct'
          else if (revealed && choice.text === shownSelected && !choice.correct) state = 'wrong'
          else if (revealed) state = 'dim'
          return (
            <button
              key={choice.text}
              ref={choice.correct ? correctChoiceRef : undefined}
              className={`choice-btn ${state}`}
              type="button"
              disabled={revealed || reviewing}
              onClick={() => handleChoice(choice)}
            >
              {choice.text}
            </button>
          )
        })}
      </div>

      {shownSelected && shownCard.explanation ? (
        <section className="explanation-card" ref={explanationRef}>
          <div className="kicker">Explanation</div>
          <p>{shownCard.explanation}</p>
        </section>
      ) : null}

      <div className="play-actions">
        {selected && !reviewing ? (
          <button className="primary-btn" type="button" onClick={handleContinue}>
            {choices.find((choice) => choice.text === selected)?.correct
              ? 'Continue'
              : 'Got it — card will return'}
          </button>
        ) : null}

        {reviewing ? (
          <button
            className="primary-btn"
            type="button"
            onClick={() => setReviewOffset((offset) => Math.max(0, offset - 1))}
          >
            {reviewOffset === 1 ? 'Back to current card' : 'Next reviewed card'}
          </button>
        ) : null}

        <div className="play-actions-row">
          <button
            className="ghost-btn"
            type="button"
            disabled={history.length === 0 || reviewOffset >= history.length}
            onClick={() => setReviewOffset((offset) => Math.min(history.length, offset + 1))}
          >
            ← Previous Card
          </button>
          <button className="ghost-btn" type="button" onClick={() => setLookBack(true)}>
            Cards / Look Back
          </button>
        </div>
      </div>

      {lookBack ? (
        <LookBackDrawer
          title={scopeLabel(scope, deck)}
          cards={sessionCards
            .slice()
            .sort((a, b) => a - b)
            .map((index) => ({ index, card: deck.cards[index] }))}
          onClose={() => setLookBack(false)}
        />
      ) : null}
    </div>
  )
}
