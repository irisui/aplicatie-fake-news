import React from 'react'
import { useUIStore } from '../../stores/useUIStore'
import { useProjectStore } from '../../stores/useProjectStore'
import { useCharacterStore } from '../../stores/useCharacterStore'
import { ro } from '../../i18n/ro'
import { Dialog } from '../ui/Dialog'
import { Button } from '../ui/Button'

export function DeleteConfirm() {
  const { showDeleteConfirm, setShowDeleteConfirm, addToast } = useUIStore()
  const { deleteProject, deleteChapter, deleteScene, currentProject } = useProjectStore()
  const { deleteCharacter } = useCharacterStore()

  if (!showDeleteConfirm) return null

  const { type, id, name } = showDeleteConfirm

  const handleClose = () => setShowDeleteConfirm(null)

  const handleConfirm = async () => {
    try {
      switch (type) {
        case 'project':
          await deleteProject(id)
          break
        case 'chapter':
          await deleteChapter(id)
          break
        case 'scene':
          await deleteScene(id)
          break
        case 'character':
          if (currentProject) {
            await deleteCharacter(id, currentProject.id)
          }
          break
      }
      addToast(`"${name}" a fost sters.`, 'success')
    } catch {
      addToast(`Eroare la stergerea "${name}".`, 'error')
    }
    handleClose()
  }

  return (
    <Dialog open={true} onClose={handleClose} title={ro.actions.delete}>
      <div className="flex flex-col gap-4">
        <p className="text-text">
          {ro.messages.confirmDelete} <strong>"{name}"</strong>?
        </p>
        <p className="text-sm text-text-secondary">{ro.messages.deleteWarning}</p>
        <div className="flex justify-end gap-2 mt-2">
          <Button variant="secondary" onClick={handleClose}>
            {ro.actions.cancel}
          </Button>
          <Button variant="danger" onClick={handleConfirm}>
            {ro.actions.delete}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
