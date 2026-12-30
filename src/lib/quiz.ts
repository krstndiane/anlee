import type { Card, QuizChoice } from '../types'

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

export function buildChoices(cards: Card[], cardIndex: number): QuizChoice[] {
  const card = cards[cardIndex]
  const stored = card.options?.filter((text) => text.trim().length > 0) ?? []
  if (stored.length >= 2 && stored.includes(card.answer)) {
    return shuffle(stored.map((text) => ({ text, correct: text === card.answer })))
  }

  const correct = card.answer
  const targetLen = correct.length
  const pool = cards
    .map((item, index) => ({ index, answer: item.answer, delta: Math.abs(item.answer.length - targetLen) }))
    .filter((item) => item.index !== cardIndex && item.answer !== correct)
    .sort((a, b) => a.delta - b.delta)

  const similar = pool.slice(0, Math.min(12, pool.length))
  const picked = shuffle(similar).slice(0, 3)

  if (picked.length < 3) {
    for (const item of pool) {
      if (picked.length >= 3) break
      if (!picked.some((choice) => choice.index === item.index)) picked.push(item)
    }
  }

  const choices: QuizChoice[] = [
    { text: correct, correct: true },
    ...picked.map((item) => ({ text: item.answer, correct: false })),
  ]
  return shuffle(choices)
}

export function indicesForPlay(
  cardCount: number,
  missed: number[],
  scope: { kind: 'round'; round: number } | { kind: 'all' } | { kind: 'missed' } | { kind: 'priority' },
  roundIndices: (count: number, round: number) => number[],
  priorityIndices: number[] = [],
): number[] {
  if (scope.kind === 'all') return Array.from({ length: cardCount }, (_, i) => i)
  if (scope.kind === 'missed') return missed.filter((index) => index >= 0 && index < cardCount)
  if (scope.kind === 'priority') return priorityIndices.filter((index) => index >= 0 && index < cardCount)
  return roundIndices(cardCount, scope.round)
}
