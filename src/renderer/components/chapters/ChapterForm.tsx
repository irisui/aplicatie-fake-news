import React, { useState } from 'react'
import { useProjectStore } from '../../stores/useProjectStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { Dialog } from '../ui/Dialog'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'

export function ChapterForm() {
  const { currentProject, createChapter } = useProjectStore()
  const { setShowChapterForm, addToast } = useUIStore()
  const [title, setTitle] = useState('')

  const handleClose = () => setShowChapterForm(false)

  const handleSave = async () => {
    if (!title.trim() || !currentProject) return
    try {
      await createChapter(currentProject.id, title.trim())
      addToast('Capitol creat cu succes.', 'success')
      handleClose()
    } catch {
      addToast('Eroare la crearea capitolului.', 'error')
    }
  }

  return (
    <Dialog open={true} onClose={handleClose} title={ro.sidebar.newChapter}>
      <div className="flex flex-col gap-4">
        <Input
          label={ro.project.title}
          value={title}
          onChange={setTitle}
          placeholder="Titlul capitolului..."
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
