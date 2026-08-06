import React from 'react'
import { ro } from '../../i18n/ro'

interface WordCounterProps {
  wordCount: number
  isSaving: boolean
}

export function WordCounter({ wordCount, isSaving }: WordCounterProps) {
  const getCountColor = () => {
    if (wordCount < 1300) return 'text-danger'
    if (wordCount <= 2000) return 'text-success'
    return 'text-warning'
  }

  return (
    <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-surface-alt text-xs">
      <span>
        <span className={`font-medium ${getCountColor()}`}>
          {ro.editor.wordCount}: {wordCount}
        </span>
        {' / '}
        <span className="text-text-secondary">{ro.editor.target}</span>
      </span>
      <span className="text-text-secondary italic">
        {isSaving ? ro.editor.saving : ro.editor.autosaved}
      </span>
    </div>
  )
}
