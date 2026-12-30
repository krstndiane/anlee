export type CardPriority = 'high' | 'normal'

export type Card = {
  question: string
  answer: string
  priority?: CardPriority
  topic?: string
  options?: string[]
  explanation?: string
}

export type Deck = {
  id: string
  day: string
  deck_title: string
  modules: string
  gizmo_url?: string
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
  | { kind: 'priority' }

export type StudyScope =
  | { kind: 'round'; round: number }
  | { kind: 'all' }
  | { kind: 'missed' }
  | { kind: 'starred' }
  | { kind: 'priority' }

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

export type LastPlayed = {
  kind: 'play' | 'flip'
  scope: PlayScope | StudyScope
  card: number
  total: number
}

export type DeckProgress = {
  mastered: number[]
  missed: number[]
  starred: number[]
  streak: number
  bestStreak: number
  completedRounds: string[]
  lastPlayed?: LastPlayed
}

export type PlaySession = {
  kind: 'play'
  deckId: string
  scope: PlayScope
  sessionCards: number[]
  queue: number[]
  choices: QuizChoice[]
  selected: string | null
  history: HistoryItem[]
  reviewOffset: number
  correctOnce: number[]
  sessionMisses: number
  streak: number
  done: boolean
}

export type FlipSession = {
  kind: 'flip'
  deckId: string
  scope: StudyScope
  order: number[]
  cursor: number
  flipped: boolean
  query: string
}

export type SavedSession = PlaySession | FlipSession

export type ProgressStore = {
  theme: Theme
  decks: Record<string, DeckProgress>
  session: SavedSession | null
}

export type Route =
  | { name: 'home' }
  | { name: 'deck'; deckId: string }
  | { name: 'play'; deckId: string; scope: PlayScope }
  | { name: 'study'; deckId: string; scope: StudyScope }
