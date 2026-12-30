import { useState } from 'react'
import { isHighPriority } from '../lib/decks'
import type { Card } from '../types'

type Props = {
  title: string
  cards: { index: number; card: Card }[]
  onClose: () => void
}

export function LookBackDrawer({ title, cards, onClose }: Props) {
  const [flipped, setFlipped] = useState<Record<number, boolean>>({})

  return (
    <>
      <button className="drawer-backdrop" type="button" aria-label="Close look back" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Look back at cards">
        <div className="drawer-handle" />
        <div className="topbar">
          <div className="brand">
            <strong>Cards / Look Back</strong>
            <span>{title}</span>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="drawer-list">
          {cards.map(({ index, card }) => {
            const showAnswer = Boolean(flipped[index])
            return (
              <button
                key={index}
                className="look-item"
                type="button"
                onClick={() => setFlipped((prev) => ({ ...prev, [index]: !prev[index] }))}
              >
                <span className="kicker">
                  {showAnswer ? 'Answer' : `Card ${index + 1}`}
                  {isHighPriority(card) ? <span className="priority-tag">Priority</span> : null}
                </span>
                <strong className="question-text">{showAnswer ? card.answer : card.question}</strong>
                {showAnswer && card.explanation ? <span className="muted">{card.explanation}</span> : null}
                <span className="muted">{showAnswer ? 'Tap to see the question' : 'Tap to flip'}</span>
              </button>
            )
          })}
        </div>
      </aside>
    </>
  )
}
