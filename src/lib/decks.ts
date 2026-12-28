import raw from '../data/all-decks.json'
import type { Deck, DeckFile, PlayScope, StudyScope } from '../types'

const data = raw as DeckFile

export const ROUND_SIZE = 15

export const decks: Deck[] = data.decks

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
  return 'Starred cards'
}

export function parsePlayScope(value: string): PlayScope | null {
  if (value === 'all') return { kind: 'all' }
  if (value === 'missed') return { kind: 'missed' }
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
