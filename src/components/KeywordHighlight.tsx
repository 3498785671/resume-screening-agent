import type { ReactNode } from 'react'

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function highlightText(text: string, keywords: string[]): ReactNode[] {
  const cleaned = keywords.map((k) => k.trim()).filter(Boolean)
  if (cleaned.length === 0) return [text]
  const re = new RegExp(`(${cleaned.map(escapeRegExp).join('|')})`, 'gi')
  const parts = text.split(re)
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return (
        <mark key={i} className="hl">
          {part}
        </mark>
      )
    }
    return <span key={i}>{part}</span>
  })
}

interface KeywordHighlightProps {
  text: string
  keywords: string[]
}

export default function KeywordHighlight({ text, keywords }: KeywordHighlightProps) {
  return <>{highlightText(text, keywords)}</>
}
