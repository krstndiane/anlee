import { useEffect, useMemo, useState } from 'react'
import { DeckScreen } from './components/DeckScreen'
import { Home } from './components/Home'
import { QuizScreen } from './components/QuizScreen'
import { StudyScreen } from './components/StudyScreen'
import { deckPath, getDeck } from './lib/decks'
import { navigate, parseHash } from './lib/hash'
import {
  addUnique,
  loadStore,
  removeValue,
  saveStore,
  toggleInList,
} from './lib/storage'
import type { DeckProgress, ProgressStore, Route, Theme } from './types'

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#12141a' : '#f6f1ea')
}

export default function App() {
  const [store, setStore] = useState<ProgressStore>(() => loadStore())
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash))

  useEffect(() => {
    applyTheme(store.theme)
    saveStore(store)
  }, [store])

  useEffect(() => {
    const onHash = () => setRoute(parseHash(location.hash))
    window.addEventListener('hashchange', onHash)
    if (!location.hash) location.hash = '#/'
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const deck = route.name === 'home' ? undefined : getDeck(route.deckId)

  const progress = useMemo(() => {
    if (!deck) return undefined
    return store.decks[deck.id]
  }, [deck, store.decks])

  function updateDeck(deckId: string, updater: (current: DeckProgress) => DeckProgress) {
    setStore((current) => ({
      ...current,
      decks: {
        ...current.decks,
        [deckId]: updater(current.decks[deckId]),
      },
    }))
  }

  function toggleTheme() {
    setStore((current) => ({
      ...current,
      theme: current.theme === 'dark' ? 'light' : 'dark',
    }))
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
        onToggleTheme={toggleTheme}
        onOpenDeck={(deckId) => navigate(deckPath(deckId))}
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
        onToggleTheme={toggleTheme}
        onBack={() => navigate('#/')}
      />
    )
  }

  if (route.name === 'play') {
    return (
      <QuizScreen
        deck={deck}
        scope={route.scope}
        progress={progress}
        theme={store.theme}
        onToggleTheme={toggleTheme}
        onBack={() => navigate(deckPath(deck.id))}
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
          updateDeck(deck.id, (current) => ({
            ...current,
            completedRounds: current.completedRounds.includes(scopeId)
              ? current.completedRounds
              : [...current.completedRounds, scopeId],
          }))
        }}
      />
    )
  }

  return (
    <StudyScreen
      deck={deck}
      scope={route.scope}
      progress={progress}
      theme={store.theme}
      onToggleTheme={toggleTheme}
      onBack={() => navigate(deckPath(deck.id))}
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
