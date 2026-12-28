export type Card = {
  question: string
  answer: string
}

export type Deck = {
  id: string
  day: string
  deck_title: string
  modules: string
  gizmo_url: string
  cards: Card[]
}

export type DeckFile = {
  decks: Deck[]
}

export type Theme = 'dark' | 'light'

export type PlayScope =
  | { kind: 'round'; round: number }
  | { kind: 'all' }
  | { kind: 'missed' }

export type StudyScope =
  | { kind: 'round'; round: number }
  | { kind: 'all' }
  | { kind: 'missed' }
  | { kind: 'starred' }

export type DeckProgress = {
  mastered: number[]
  missed: number[]
  starred: number[]
  streak: number
  bestStreak: number
  completedRounds: string[]
}

export type ProgressStore = {
  theme: Theme
  decks: Record<string, DeckProgress>
}

export type Route =
  | { name: 'home' }
  | { name: 'deck'; deckId: string }
  | { name: 'play'; deckId: string; scope: PlayScope }
  | { name: 'study'; deckId: string; scope: StudyScope }

export type QuizChoice = {
  text: string
  correct: boolean
}

export type HistoryItem = {
  cardIndex: number
  question: string
  answer: string
  choices: QuizChoice[]
  selected: string
  wasCorrect: boolean
}
