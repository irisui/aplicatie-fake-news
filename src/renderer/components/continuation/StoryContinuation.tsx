import React, { useState } from 'react'
import { ro } from '../../i18n/ro'
import { Button } from '../ui/Button'

export function StoryContinuation() {
  const [storyText, setStoryText] = useState('')

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold text-text">{ro.panels.continuation}</h3>

      <textarea
        value={storyText}
        onChange={(e) => setStoryText(e.target.value)}
        placeholder={ro.continuation.pasteStory}
        rows={8}
        className="w-full px-3 py-2 text-sm border border-border rounded-md bg-surface
          text-text placeholder:text-text-secondary/60 resize-y
          focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
      />

      <Button disabled>
        {ro.continuation.continueButton}
      </Button>

      <div className="p-3 bg-surface rounded-lg border border-border">
        <p className="text-sm text-text-secondary italic">{ro.continuation.aiComingSoon}</p>
      </div>

      <div className="min-h-[100px] p-3 bg-surface-alt rounded border border-border">
        <p className="text-xs text-text-secondary/50 italic">{ro.continuation.outputPlaceholder}</p>
      </div>
    </div>
  )
}
