import raw from '../data/all-decks.json'
import type { Deck, DeckFile, PlayScope, StudyScope } from '../types'

const data = raw as DeckFile

export const ROUND_SIZE = 15

export const decks: Deck[] = data.decks

export const STUDY_ORDER: { id: string; dateLabel: string }[] = [
  { id: 'focus-what-to-really-study', dateLabel: 'recommended · start here' },
  { id: 'day-1', dateLabel: 'done Dec 28-29' },
  { id: 'day-2', dateLabel: 'Dec 29' },
  { id: 'test-taker-priorities', dateLabel: 'daily from Dec 30' },
  { id: 'day-8a', dateLabel: 'Dec 30' },
  { id: 'day-8b', dateLabel: 'Dec 31' },
  { id: 'day-3', dateLabel: 'Jan 1' },
  { id: 'day-4', dateLabel: 'Jan 2' },
  { id: 'day-5', dateLabel: 'Jan 3' },
  { id: 'day-6', dateLabel: 'Jan 4' },
  { id: 'day-7', dateLabel: 'Jan 5' },
]

export const FOCUS_DECK_ID = 'focus-what-to-really-study'

export function studyDecks(): Deck[] {
  return STUDY_ORDER.map((item) => getDeck(item.id)).filter((deck): deck is Deck => Boolean(deck))
}

export function dateLabelFor(deckId: string): string | undefined {
  return STUDY_ORDER.find((item) => item.id === deckId)?.dateLabel
}

export function highPriorityIndices(deck: Deck): number[] {
  return deck.cards.flatMap((card, index) => (card.priority === 'high' ? [index] : []))
}

export function showPriorityCards(deck: Deck): boolean {
  const high = highPriorityIndices(deck).length
  return high > 0 && high < deck.cards.length
}

export function isHighPriority(card: { priority?: string }): boolean {
  return card.priority === 'high'
}

export function getDeck(deckId: string): Deck | undefined {
  return decks.find((deck) => deck.id === deckId)
}

export function roundCount(cardCount: number): number {
  return Math.max(1, Math.ceil(cardCount / ROUND_SIZE))
}

export function roundBounds(cardCount: number, round: number): { start: number; end: number } {
  const start = (round - 1) * ROUND_SIZE
  const end = Math.min(cardCount, start + ROUND_SIZE)
  return { start, end }
}

export function indicesForRound(cardCount: number, round: number): number[] {
  const { start, end } = roundBounds(cardCount, round)
  const indices: number[] = []
  for (let i = start; i < end; i += 1) indices.push(i)
  return indices
}

export function scopeKey(scope: PlayScope | StudyScope): string {
  if (scope.kind === 'round') return `round-${scope.round}`
  return scope.kind
}

export function scopeLabel(scope: PlayScope | StudyScope, deck: Deck): string {
  if (scope.kind === 'round') {
    const { start, end } = roundBounds(deck.cards.length, scope.round)
    return `Round ${scope.round} · cards ${start + 1}–${end}`
  }
  if (scope.kind === 'all') return `Full deck · ${deck.cards.length} cards`
  if (scope.kind === 'missed') return 'Missed cards drill'
  if (scope.kind === 'priority') return `Priority cards · ${highPriorityIndices(deck).length}`
  return 'Starred cards'
}

export function parsePlayScope(value: string): PlayScope | null {
  if (value === 'all') return { kind: 'all' }
  if (value === 'missed') return { kind: 'missed' }
  if (value === 'priority') return { kind: 'priority' }
  const match = /^round-(\d+)$/.exec(value)
  if (!match) return null
  const round = Number(match[1])
  if (!Number.isInteger(round) || round < 1) return null
  return { kind: 'round', round }
}

export function parseStudyScope(value: string): StudyScope | null {
  if (value === 'starred') return { kind: 'starred' }
  return parsePlayScope(value)
}

export function playPath(deckId: string, scope: PlayScope): string {
  return `#/play/${deckId}/${scopeKey(scope)}`
}

export function studyPath(deckId: string, scope: StudyScope): string {
  return `#/study/${deckId}/${scopeKey(scope)}`
}

export function deckPath(deckId: string): string {
  return `#/deck/${deckId}`
}
