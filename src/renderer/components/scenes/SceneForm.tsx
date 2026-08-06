import React, { useState } from 'react'
import { useProjectStore } from '../../stores/useProjectStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { Dialog } from '../ui/Dialog'
import { Input } from '../ui/Input'
import { Textarea } from '../ui/Textarea'
import { Button } from '../ui/Button'

export function SceneForm() {
  const { currentChapter, createScene } = useProjectStore()
  const { setShowSceneForm, addToast } = useUIStore()
  const [title, setTitle] = useState('')
  const [objective, setObjective] = useState('')

  const handleClose = () => setShowSceneForm(false)

  const handleSave = async () => {
    if (!title.trim() || !currentChapter) return
    try {
      await createScene(currentChapter.id, title.trim(), objective.trim())
      addToast('Scena creata cu succes.', 'success')
      handleClose()
    } catch {
      addToast('Eroare la crearea scenei.', 'error')
    }
  }

  return (
    <Dialog open={true} onClose={handleClose} title={ro.sidebar.newScene}>
      <div className="flex flex-col gap-4">
        <Input
          label={ro.scene.title}
          value={title}
          onChange={setTitle}
          placeholder="Titlul scenei..."
        />
        <Textarea
          label={ro.scene.objective}
          value={objective}
          onChange={setObjective}
          placeholder="Care este obiectivul acestei scene?"
          rows={3}
        />
        <div className="flex justify-end gap-2 mt-2">
          <Button variant="secondary" onClick={handleClose}>
            {ro.actions.cancel}
          </Button>
          <Button onClick={handleSave} disabled={!title.trim()}>
            {ro.actions.save}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
