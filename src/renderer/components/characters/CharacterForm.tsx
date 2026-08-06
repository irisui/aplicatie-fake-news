import React, { useState } from 'react'
import { useCharacterStore } from '../../stores/useCharacterStore'
import { useProjectStore } from '../../stores/useProjectStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { Dialog } from '../ui/Dialog'
import { Input } from '../ui/Input'
import { Textarea } from '../ui/Textarea'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'

const roleOptions = ro.character.roles.map((r) => ({ value: r, label: r }))

export function CharacterForm() {
  const { currentCharacter, createCharacter, updateCharacter } = useCharacterStore()
  const currentProject = useProjectStore((s) => s.currentProject)
  const { setShowCharacterForm, addToast } = useUIStore()

  const isEditing = !!currentCharacter

  const [name, setName] = useState(isEditing ? currentCharacter.name : '')
  const [role, setRole] = useState(isEditing ? currentCharacter.role : ro.character.roles[0])
  const [physicalTraits, setPhysicalTraits] = useState(isEditing ? currentCharacter.physical_traits : '')
  const [personality, setPersonality] = useState(isEditing ? currentCharacter.personality : '')
  const [history, setHistory] = useState(isEditing ? currentCharacter.history : '')
  const [notes, setNotes] = useState(isEditing ? currentCharacter.notes : '')

  const handleClose = () => {
    setShowCharacterForm(false)
  }

  const handleSave = async () => {
    if (!name.trim() || !currentProject) return
    try {
      const data = {
        name: name.trim(),
        role,
        physical_traits: physicalTraits.trim(),
        personality: personality.trim(),
        history: history.trim(),
        notes: notes.trim(),
      }
      if (isEditing) {
        await updateCharacter(currentCharacter.id, data)
        addToast('Personaj actualizat cu succes.', 'success')
      } else {
        await createCharacter(currentProject.id, data)
        addToast('Personaj creat cu succes.', 'success')
      }
      handleClose()
    } catch {
      addToast('Eroare la salvarea personajului.', 'error')
    }
  }

  return (
    <Dialog
      open={true}
      onClose={handleClose}
      title={isEditing ? `${ro.actions.edit} personaj` : 'Personaj Nou'}
    >
      <div className="flex flex-col gap-3">
        <Input
          label={ro.character.name}
          value={name}
          onChange={setName}
          placeholder="Numele personajului..."
        />
        <Select
          label={ro.character.role}
          value={role}
          onChange={setRole}
          options={roleOptions}
        />
        <Textarea
          label={ro.character.physicalTraits}
          value={physicalTraits}
          onChange={setPhysicalTraits}
          placeholder="Descrie aspectul fizic..."
          rows={2}
        />
        <Textarea
          label={ro.character.personality}
          value={personality}
          onChange={setPersonality}
          placeholder="Trasaturi de personalitate..."
          rows={2}
        />
        <Textarea
          label={ro.character.history}
          value={history}
          onChange={setHistory}
          placeholder="Istoria personajului..."
          rows={2}
        />
        <Textarea
          label={ro.character.notes}
          value={notes}
          onChange={setNotes}
          placeholder="Note suplimentare..."
          rows={2}
        />
        <div className="flex justify-end gap-2 mt-2">
          <Button variant="secondary" onClick={handleClose}>
            {ro.actions.cancel}
          </Button>
          <Button onClick={handleSave} disabled={!name.trim()}>
            {ro.actions.save}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
