import type { DeckProgress, ProgressStore, Theme } from '../types'
import { decks } from './decks'
import { sanitizeLastPlayed, sanitizeSession } from './session'

const STORAGE_KEY = 'anlee-caie-progress-v1'

function emptyDeckProgress(): DeckProgress {
  return {
    mastered: [],
    missed: [],
    starred: [],
    streak: 0,
    bestStreak: 0,
    completedRounds: [],
  }
}

function emptyStore(): ProgressStore {
  const store: ProgressStore = { theme: 'dark', decks: {}, session: null }
  for (const deck of decks) store.decks[deck.id] = emptyDeckProgress()
  return store
}

function uniqueSorted(values: number[]): number[] {
  return [...new Set(values.filter((n) => Number.isInteger(n) && n >= 0))].sort((a, b) => a - b)
}

function sanitizeDeck(raw: unknown, cardCount: number): DeckProgress {
  const base = emptyDeckProgress()
  if (!raw || typeof raw !== 'object') return base
  const value = raw as Partial<DeckProgress>
  const inRange = (n: number) => n < cardCount
  return {
    mastered: uniqueSorted(Array.isArray(value.mastered) ? value.mastered : []).filter(inRange),
    missed: uniqueSorted(Array.isArray(value.missed) ? value.missed : []).filter(inRange),
    starred: uniqueSorted(Array.isArray(value.starred) ? value.starred : []).filter(inRange),
    streak: Number.isFinite(value.streak) ? Math.max(0, Math.floor(value.streak as number)) : 0,
    bestStreak: Number.isFinite(value.bestStreak)
      ? Math.max(0, Math.floor(value.bestStreak as number))
      : 0,
    completedRounds: Array.isArray(value.completedRounds)
      ? [...new Set(value.completedRounds.filter((item) => typeof item === 'string'))]
      : [],
    lastPlayed: sanitizeLastPlayed(value.lastPlayed),
  }
}

export function loadStore(): ProgressStore {
  const fallback = emptyStore()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<ProgressStore>
    const theme: Theme = parsed.theme === 'light' ? 'light' : 'dark'
    const next: ProgressStore = { theme, decks: {}, session: sanitizeSession(parsed.session) }
    for (const deck of decks) {
      next.decks[deck.id] = sanitizeDeck(parsed.decks?.[deck.id], deck.cards.length)
    }
    return next
  } catch {
    return fallback
  }
}

export function saveStore(store: ProgressStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
}

export function masteryPercent(progress: DeckProgress, cardCount: number): number {
  if (cardCount === 0) return 0
  return Math.round((progress.mastered.length / cardCount) * 100)
}

export function toggleInList(list: number[], index: number): number[] {
  return list.includes(index) ? list.filter((item) => item !== index) : uniqueSorted([...list, index])
}

export function addUnique(list: number[], index: number): number[] {
  return list.includes(index) ? list : uniqueSorted([...list, index])
}

export function removeValue(list: number[], index: number): number[] {
  return list.filter((item) => item !== index)
}
