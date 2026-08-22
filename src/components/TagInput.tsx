import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { XIcon, PlusIcon } from './Icons'

interface TagInputProps {
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
}

export default function TagInput({ value, onChange, placeholder }: TagInputProps) {
  const [text, setText] = useState('')

  function addTag(raw: string) {
    const tag = raw.trim().replace(/[,，、;；]+$/, '').trim()
    if (!tag) return
    if (!value.includes(tag)) onChange([...value, tag])
    setText('')
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
      e.preventDefault()
      addTag(text)
    } else if (e.key === 'Backspace' && text === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  function removeTag(tag: string) {
    onChange(value.filter((t) => t !== tag))
  }

  return (
    <div className="tag-input">
      {value.length > 0 && (
        <div className="tag-input-list">
          {value.map((tag) => (
            <span key={tag} className="chip">
              {tag}
              <button type="button" onClick={() => removeTag(tag)} aria-label={`移除 ${tag}`}>
                <XIcon width={12} height={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="tag-input-row">
        <PlusIcon width={15} height={15} className="tag-input-plus" />
        <input
          className="tag-input-field"
          value={text}
          placeholder={placeholder ?? '输入后回车添加'}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => text && addTag(text)}
        />
      </div>
    </div>
  )
}
