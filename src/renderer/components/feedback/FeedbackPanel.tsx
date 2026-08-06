import React, { useState, useEffect, useCallback } from 'react'
import { useProjectStore } from '../../stores/useProjectStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { Button } from '../ui/Button'
import type { Feedback } from '../../types/models'

export function FeedbackPanel() {
  const currentScene = useProjectStore((s) => s.currentScene)
  const addToast = useUIStore((s) => s.addToast)

  const [feedbackList, setFeedbackList] = useState<Feedback[]>([])
  const [rating, setRating] = useState(0)
  const [notes, setNotes] = useState('')

  const loadFeedback = useCallback(async () => {
    if (!currentScene) return
    try {
      const list = await window.api.getFeedback(currentScene.id)
      setFeedbackList(list)
    } catch {
      // silently fail
    }
  }, [currentScene?.id])

  useEffect(() => {
    loadFeedback()
  }, [loadFeedback])

  if (!currentScene) {
    return <p className="text-sm text-text-secondary">Selecteaza o scena.</p>
  }

  const handleSubmit = async () => {
    if (rating === 0) return
    try {
      await window.api.createFeedback(currentScene.id, rating, notes.trim())
      addToast(ro.feedback.addFeedback + ' - succes!', 'success')
      setRating(0)
      setNotes('')
      await loadFeedback()
    } catch {
      addToast('Eroare la adaugarea feedback-ului.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold text-text">{ro.panels.feedback}</h3>

      {/* Star rating */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-text">{ro.feedback.rating}</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => setRating(star)}
              className={`text-2xl cursor-pointer transition-colors
                ${star <= rating ? 'text-warning' : 'text-border'}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-text">{ro.feedback.notes}</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Observatii despre aceasta scena..."
          rows={3}
          className="w-full px-3 py-2 text-sm border border-border rounded-md bg-surface
            text-text placeholder:text-text-secondary/60 resize-y
            focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
      </div>

      <Button size="sm" onClick={handleSubmit} disabled={rating === 0}>
        {ro.feedback.addFeedback}
      </Button>

      {/* Previous feedback */}
      <div className="flex flex-col gap-2 mt-2">
        {feedbackList.length === 0 && (
          <p className="text-xs text-text-secondary">{ro.feedback.noFeedback}</p>
        )}

        {feedbackList.map((fb) => (
          <div key={fb.id} className="p-2 bg-surface rounded border border-border">
            <div className="flex items-center gap-1 mb-1">
              {Array.from({ length: 5 }, (_, i) => (
                <span
                  key={i}
                  className={`text-sm ${i < fb.rating ? 'text-warning' : 'text-border'}`}
                >
                  ★
                </span>
              ))}
              <span className="text-xs text-text-secondary ml-2">
                {new Date(fb.created_at).toLocaleDateString('ro-RO')}
              </span>
            </div>
            {fb.notes && (
              <p className="text-xs text-text-secondary">{fb.notes}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
