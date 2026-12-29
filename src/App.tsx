import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DeckScreen } from './components/DeckScreen'
import { Home } from './components/Home'
import { QuizScreen } from './components/QuizScreen'
import { StudyScreen } from './components/StudyScreen'
import { deckPath, getDeck } from './lib/decks'
import { navigate, parseHash } from './lib/hash'
import {
  lastPlayedFromSession,
  continueQuizPath,
  nextSessionAfterRound,
  sessionMatchesFlip,
  sessionMatchesPlay,
} from './lib/session'
import {
  addUnique,
  loadStore,
  removeValue,
  saveStore,
  toggleInList,
} from './lib/storage'
import type { DeckProgress, FlipSession, PlaySession, ProgressStore, Route, SavedSession, Theme } from './types'

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#12141a' : '#f6f1ea')
}

export default function App() {
  const [store, setStore] = useState<ProgressStore>(() => loadStore())
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash))
  const storeRef = useRef(store)
  storeRef.current = store

  const persist = useCallback((next: ProgressStore) => {
    storeRef.current = next
    saveStore(next)
    setStore(next)
  }, [])

  useEffect(() => {
    applyTheme(store.theme)
    saveStore(store)
  }, [store])

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash(location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    if (!location.hash) location.hash = '#/'
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const flush = () => saveStore(storeRef.current)
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const deck = route.name === 'home' ? undefined : getDeck(route.deckId)

  const progress = useMemo(() => {
    if (!deck) return undefined
    return store.decks[deck.id]
  }, [deck, store.decks])

  function updateDeck(deckId: string, updater: (current: DeckProgress) => DeckProgress) {
    persist({
      ...storeRef.current,
      decks: {
        ...storeRef.current.decks,
        [deckId]: updater(storeRef.current.decks[deckId]),
      },
    })
  }

  const saveSession = useCallback((session: SavedSession | null) => {
    const current = storeRef.current
    const decksNext = { ...current.decks }
    if (session) {
      const deckProgress = decksNext[session.deckId]
      if (deckProgress) {
        decksNext[session.deckId] = {
          ...deckProgress,
          lastPlayed: lastPlayedFromSession(session),
        }
      }
    }
    persist({
      ...current,
      decks: decksNext,
      session,
    })
  }, [persist])

  const onPlaySession = useCallback(
    (session: PlaySession) => {
      if (session.done || session.scope.kind === 'priority') return
      saveSession(session)
    },
    [saveSession],
  )

  const onFlipSession = useCallback(
    (session: FlipSession) => {
      if (session.scope.kind === 'priority') return
      saveSession(session)
    },
    [saveSession],
  )

  function toggleTheme() {
    persist({
      ...storeRef.current,
      theme: storeRef.current.theme === 'dark' ? 'light' : 'dark',
    })
  }

  if (route.name !== 'home' && (!deck || !progress)) {
    return (
      <div className="app-shell">
        <div className="empty">
          <h2>Deck not found</h2>
          <button className="primary-btn" type="button" onClick={() => navigate('#/')}>
            Back home
          </button>
        </div>
      </div>
    )
  }

  if (route.name === 'home') {
    return (
      <Home
        theme={store.theme}
        progress={store.decks}
        session={store.session}
        onToggleTheme={toggleTheme}
        onOpenDeck={(deckId) => navigate(deckPath(deckId))}
        onContinue={() => {
          if (store.session) navigate(continueQuizPath(store.session))
        }}
        onStartFresh={() => saveSession(null)}
      />
    )
  }

  if (!deck || !progress) return null

  if (route.name === 'deck') {
    return (
      <DeckScreen
        deck={deck}
        progress={progress}
        theme={store.theme}
        session={store.session}
        onToggleTheme={toggleTheme}
        onBack={() => navigate('#/')}
      />
    )
  }

  if (route.name === 'play') {
    const resume = sessionMatchesPlay(store.session, deck.id, route.scope)
      ? (store.session as PlaySession)
      : null
    return (
      <QuizScreen
        key={`${deck.id}-${route.scope.kind}-${route.scope.kind === 'round' ? route.scope.round : ''}`}
        deck={deck}
        scope={route.scope}
        progress={progress}
        theme={store.theme}
        onToggleTheme={toggleTheme}
        onBack={() => navigate(deckPath(deck.id))}
        resume={route.scope.kind === 'priority' ? null : resume}
        onSessionChange={onPlaySession}
        onAnswer={(cardIndex, correct) => {
          updateDeck(deck.id, (current) => {
            const streak = correct ? current.streak + 1 : 0
            return {
              ...current,
              streak,
              bestStreak: Math.max(current.bestStreak, streak),
              mastered: correct ? addUnique(current.mastered, cardIndex) : removeValue(current.mastered, cardIndex),
              missed: correct ? removeValue(current.missed, cardIndex) : addUnique(current.missed, cardIndex),
            }
          })
        }}
        onComplete={(scopeId) => {
          if (route.scope.kind === 'priority') return
          updateDeck(deck.id, (current) => ({
            ...current,
            completedRounds: current.completedRounds.includes(scopeId)
              ? current.completedRounds
              : [...current.completedRounds, scopeId],
          }))
          if (route.scope.kind === 'round') {
            saveSession(nextSessionAfterRound(deck.id, route.scope.round, storeRef.current))
          } else {
            saveSession(null)
          }
        }}
      />
    )
  }

  const resume = sessionMatchesFlip(store.session, deck.id, route.scope)
    ? (store.session as FlipSession)
    : null

  return (
    <StudyScreen
      key={`${deck.id}-study-${route.scope.kind}-${route.scope.kind === 'round' ? route.scope.round : ''}`}
      deck={deck}
      scope={route.scope}
      progress={progress}
      theme={store.theme}
      onToggleTheme={toggleTheme}
      onBack={() => navigate(deckPath(deck.id))}
      resume={route.scope.kind === 'priority' ? null : resume}
      onSessionChange={onFlipSession}
      onGotIt={(cardIndex) => {
        updateDeck(deck.id, (current) => ({
          ...current,
          mastered: addUnique(current.mastered, cardIndex),
          missed: removeValue(current.missed, cardIndex),
        }))
      }}
      onReviewAgain={(cardIndex) => {
        updateDeck(deck.id, (current) => ({
          ...current,
          mastered: removeValue(current.mastered, cardIndex),
          missed: addUnique(current.missed, cardIndex),
        }))
      }}
      onToggleStar={(cardIndex) => {
        updateDeck(deck.id, (current) => ({
          ...current,
          starred: toggleInList(current.starred, cardIndex),
        }))
      }}
    />
  )
}
