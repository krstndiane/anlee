import { decks, getDeck, playPath, roundBounds, roundCount, scopeKey, studyPath } from './decks'
import type {
  DeckProgress,
  HistoryItem,
  LastPlayed,
  PlayScope,
  ProgressStore,
  QuizChoice,
  SavedSession,
  StudyScope,
} from '../types'

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => Number.isInteger(item) && item >= 0)
}

function isChoices(value: unknown): value is QuizChoice[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as QuizChoice).text === 'string' &&
        typeof (item as QuizChoice).correct === 'boolean',
    )
  )
}

function isHistory(value: unknown): value is HistoryItem[] {
  return (
    Array.isArray(value) &&
    value.every((item) => {
      if (!item || typeof item !== 'object') return false
      const entry = item as HistoryItem
      return (
        Number.isInteger(entry.cardIndex) &&
        typeof entry.question === 'string' &&
        typeof entry.answer === 'string' &&
        isChoices(entry.choices) &&
        typeof entry.selected === 'string' &&
        typeof entry.wasCorrect === 'boolean'
      )
    })
  )
}

function parsePlayScope(raw: unknown): PlayScope | null {
  if (!raw || typeof raw !== 'object') return null
  const scope = raw as PlayScope
  if (scope.kind === 'all' || scope.kind === 'missed' || scope.kind === 'priority') return { kind: scope.kind }
  if (scope.kind === 'round' && Number.isInteger(scope.round) && scope.round >= 1) {
    return { kind: 'round', round: scope.round }
  }
  return null
}

function parseStudyScope(raw: unknown): StudyScope | null {
  if (!raw || typeof raw !== 'object') return null
  const scope = raw as StudyScope
  if (scope.kind === 'starred') return { kind: 'starred' }
  return parsePlayScope(scope)
}

export function sanitizeSession(raw: unknown): SavedSession | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as SavedSession
  const deck = typeof value.deckId === 'string' ? getDeck(value.deckId) : undefined
  if (!deck) return null

  if (value.kind === 'play') {
    const scope = parsePlayScope(value.scope)
    if (!scope) return null
    if (!isNumberArray(value.sessionCards) || !isNumberArray(value.queue) || !isChoices(value.choices)) {
      return null
    }
    if (!isHistory(value.history) || !isNumberArray(value.correctOnce)) return null
    const inRange = (n: number) => n < deck.cards.length
    if (![...value.sessionCards, ...value.queue, ...value.correctOnce].every(inRange)) return null
    return {
      kind: 'play',
      deckId: deck.id,
      scope,
      sessionCards: value.sessionCards,
      queue: value.queue,
      choices: value.choices,
      selected: typeof value.selected === 'string' ? value.selected : null,
      history: value.history,
      reviewOffset: Number.isInteger(value.reviewOffset) ? Math.max(0, value.reviewOffset) : 0,
      correctOnce: value.correctOnce,
      sessionMisses: Number.isFinite(value.sessionMisses) ? Math.max(0, value.sessionMisses) : 0,
      streak: Number.isFinite(value.streak) ? Math.max(0, value.streak) : 0,
      done: Boolean(value.done),
    }
  }

  if (value.kind === 'flip') {
    const scope = parseStudyScope(value.scope)
    if (!scope) return null
    if (!isNumberArray(value.order)) return null
    if (!value.order.every((n) => n < deck.cards.length)) return null
    return {
      kind: 'flip',
      deckId: deck.id,
      scope,
      order: value.order,
      cursor: Number.isInteger(value.cursor) ? Math.max(0, value.cursor) : 0,
      flipped: Boolean(value.flipped),
      query: typeof value.query === 'string' ? value.query : '',
    }
  }

  return null
}

export function sanitizeLastPlayed(raw: unknown): LastPlayed | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const value = raw as LastPlayed
  if (value.kind !== 'play' && value.kind !== 'flip') return undefined
  const scope = value.kind === 'play' ? parsePlayScope(value.scope) : parseStudyScope(value.scope)
  if (!scope) return undefined
  return {
    kind: value.kind,
    scope,
    card: Number.isInteger(value.card) ? Math.max(1, value.card) : 1,
    total: Number.isInteger(value.total) ? Math.max(0, value.total) : 0,
  }
}

export function playCardNumber(session: Extract<SavedSession, { kind: 'play' }>): number {
  const total = session.sessionCards.length
  if (total === 0) return 1
  if (session.done) return total
  const uniqueAnswered = new Set(session.history.map((item) => item.cardIndex)).size
  const current = session.selected ? Math.max(1, uniqueAnswered) : uniqueAnswered + 1
  return Math.min(total, current)
}

export function sessionPath(session: SavedSession): string {
  if (session.kind === 'play') return playPath(session.deckId, session.scope)
  return studyPath(session.deckId, session.scope)
}

export function continueQuizPath(session: SavedSession): string {
  if (session.kind === 'play') return playPath(session.deckId, session.scope)
  if (session.scope.kind === 'round') {
    return playPath(session.deckId, { kind: 'round', round: session.scope.round })
  }
  if (session.scope.kind === 'missed') return playPath(session.deckId, { kind: 'missed' })
  if (session.scope.kind === 'priority') return playPath(session.deckId, { kind: 'priority' })
  return playPath(session.deckId, { kind: 'all' })
}

function playTotal(session: Extract<SavedSession, { kind: 'play' }>): number {
  if (session.sessionCards.length > 0) return session.sessionCards.length
  const deck = getDeck(session.deckId)
  if (!deck) return 1
  if (session.scope.kind === 'round') {
    const { start, end } = roundBounds(deck.cards.length, session.scope.round)
    return Math.max(1, end - start)
  }
  if (session.scope.kind === 'all') return deck.cards.length
  if (session.scope.kind === 'priority') {
    return Math.max(1, deck.cards.filter((card) => card.priority === 'high').length)
  }
  return Math.max(1, deck.cards.length)
}

export function sessionLabel(session: SavedSession): string {
  const deck = getDeck(session.deckId)
  const day = deck?.day ?? session.deckId
  if (session.kind === 'play') {
    const total = playTotal(session)
    const card = session.sessionCards.length === 0 ? 1 : playCardNumber(session)
    if (session.scope.kind === 'round') {
      return `Continue: ${day} · Round ${session.scope.round} · Card ${card}/${total}`
    }
    if (session.scope.kind === 'all') {
      return `Continue: ${day} · Full deck · Card ${card}/${total}`
    }
    if (session.scope.kind === 'priority') {
      return `Continue: ${day} · Priority cards · Card ${card}/${total}`
    }
    return `Continue: ${day} · Missed cards · Card ${card}/${total}`
  }

  if (session.scope.kind === 'round') {
    const bounds = deck ? roundBounds(deck.cards.length, session.scope.round) : { start: 0, end: 15 }
    const total = Math.max(1, bounds.end - bounds.start)
    return `Continue: ${day} · Round ${session.scope.round} · Card 1/${total}`
  }
  if (session.scope.kind === 'missed') {
    return `Continue: ${day} · Missed cards · Card 1`
  }
  return `Continue: ${day} · Full deck · Card 1/${deck?.cards.length ?? 1}`
}

export function lastPlayedLabel(last: LastPlayed): string {
  if (last.kind === 'play') {
    if (last.scope.kind === 'round') return `Last: Round ${last.scope.round} · Card ${last.card}/${last.total}`
    if (last.scope.kind === 'all') return `Last: Full deck · Card ${last.card}/${last.total}`
    if (last.scope.kind === 'priority') return `Last: Priority · Card ${last.card}/${last.total}`
    return `Last: Missed · Card ${last.card}/${last.total}`
  }
  if (last.scope.kind === 'round') return `Last: Flip Round ${last.scope.round} · Card ${last.card}/${last.total}`
  if (last.scope.kind === 'all') return `Last: Flip · Card ${last.card}/${last.total}`
  if (last.scope.kind === 'missed') return `Last: Flip missed · Card ${last.card}/${last.total}`
  if (last.scope.kind === 'priority') return `Last: Flip priority · Card ${last.card}/${last.total}`
  return `Last: Starred · Card ${last.card}/${last.total}`
}

export function lastPlayedFromSession(session: SavedSession): LastPlayed {
  if (session.kind === 'play') {
    return {
      kind: 'play',
      scope: session.scope,
      card: session.sessionCards.length === 0 ? 1 : playCardNumber(session),
      total: playTotal(session),
    }
  }
  return {
    kind: 'flip',
    scope: session.scope,
    card: Math.min(session.order.length || 1, session.cursor + 1),
    total: session.order.length,
  }
}

export function nextUnfinishedRound(progress: DeckProgress, cardCount: number): number {
  const total = roundCount(cardCount)
  for (let round = 1; round <= total; round += 1) {
    if (!progress.completedRounds.includes(`round-${round}`)) return round
  }
  return total
}

export function nextSessionAfterRound(
  deckId: string,
  round: number,
  store: ProgressStore,
): SavedSession | null {
  const deck = getDeck(deckId)
  if (!deck) return null
  const totalRounds = roundCount(deck.cards.length)
  if (round < totalRounds) {
    return {
      kind: 'play',
      deckId,
      scope: { kind: 'round', round: round + 1 },
      sessionCards: [],
      queue: [],
      choices: [],
      selected: null,
      history: [],
      reviewOffset: 0,
      correctOnce: [],
      sessionMisses: 0,
      streak: store.decks[deckId]?.streak ?? 0,
      done: false,
    }
  }

  const deckIndex = decks.findIndex((item) => item.id === deckId)
  const nextDeck = decks[deckIndex + 1]
  if (!nextDeck) return null
  return {
    kind: 'play',
    deckId: nextDeck.id,
    scope: { kind: 'round', round: 1 },
    sessionCards: [],
    queue: [],
    choices: [],
    selected: null,
    history: [],
    reviewOffset: 0,
    correctOnce: [],
    sessionMisses: 0,
    streak: store.decks[nextDeck.id]?.streak ?? 0,
    done: false,
  }
}

export function sessionMatchesPlay(session: SavedSession | null, deckId: string, scope: PlayScope): boolean {
  return Boolean(
    session &&
      session.kind === 'play' &&
      session.deckId === deckId &&
      scopeKey(session.scope) === scopeKey(scope) &&
      (session.queue.length > 0 || session.history.length > 0 || session.done),
  )
}

export function sessionMatchesFlip(session: SavedSession | null, deckId: string, scope: StudyScope): boolean {
  return Boolean(
    session &&
      session.kind === 'flip' &&
      session.deckId === deckId &&
      scopeKey(session.scope) === scopeKey(scope) &&
      session.order.length > 0,
  )
}
