import React from 'react'
import { useCharacterStore } from '../../stores/useCharacterStore'
import { useProjectStore } from '../../stores/useProjectStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { Button } from '../ui/Button'

export function CharacterList() {
  const { characters, setCurrentCharacter } = useCharacterStore()
  const currentProject = useProjectStore((s) => s.currentProject)
  const { setShowCharacterForm, setShowDeleteConfirm } = useUIStore()

  const handleNew = () => {
    setCurrentCharacter(null)
    setShowCharacterForm(true)
  }

  const handleEdit = (character: (typeof characters)[0]) => {
    setCurrentCharacter(character)
    setShowCharacterForm(true)
  }

  if (!currentProject) {
    return (
      <p className="text-sm text-text-secondary">Selecteaza un proiect pentru a vedea personajele.</p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <Button size="sm" onClick={handleNew}>
        + Personaj Nou
      </Button>

      {characters.length === 0 && (
        <p className="text-sm text-text-secondary">{ro.messages.noCharacters}</p>
      )}

      {characters.map((char) => (
        <div
          key={char.id}
          className="p-3 bg-surface rounded-lg border border-border cursor-pointer
            hover:border-primary/40 transition-colors"
          onClick={() => handleEdit(char)}
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-text">{char.name}</h4>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowDeleteConfirm({ type: 'character', id: char.id, name: char.name })
              }}
              className="text-text-secondary/50 hover:text-danger text-xs cursor-pointer"
            >
              {ro.actions.delete}
            </button>
          </div>
          <span className="text-xs text-text-secondary">{char.role}</span>
        </div>
      ))}
    </div>
  )
}
