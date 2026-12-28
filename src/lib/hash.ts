import type { Route } from '../types'
import { parsePlayScope, parseStudyScope } from './decks'

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  const parts = path.split('/').filter(Boolean)

  if (parts.length === 0) return { name: 'home' }

  if (parts[0] === 'deck' && parts[1]) {
    return { name: 'deck', deckId: parts[1] }
  }

  if (parts[0] === 'play' && parts[1] && parts[2]) {
    const scope = parsePlayScope(parts[2])
    if (scope) return { name: 'play', deckId: parts[1], scope }
  }

  if (parts[0] === 'study' && parts[1] && parts[2]) {
    const scope = parseStudyScope(parts[2])
    if (scope) return { name: 'study', deckId: parts[1], scope }
  }

  return { name: 'home' }
}

export function navigate(path: string): void {
  const next = path.startsWith('#') ? path : `#${path}`
  if (location.hash === next) {
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    return
  }
  location.hash = next
}
