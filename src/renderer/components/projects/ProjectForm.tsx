import React, { useState } from 'react'
import { useProjectStore } from '../../stores/useProjectStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { Dialog } from '../ui/Dialog'
import { Input } from '../ui/Input'
import { Textarea } from '../ui/Textarea'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'

const genreOptions = ro.project.genres.map((g) => ({ value: g, label: g }))

export function ProjectForm() {
  const { currentProject, createProject, updateProject } = useProjectStore()
  const { setShowProjectForm, addToast } = useUIStore()

  // If currentProject exists, we are editing; otherwise creating
  const isEditing = !!currentProject
  const [title, setTitle] = useState(isEditing ? currentProject.title : '')
  const [genre, setGenre] = useState(isEditing ? currentProject.genre : ro.project.genres[0])
  const [description, setDescription] = useState(isEditing ? currentProject.description : '')

  const handleClose = () => setShowProjectForm(false)

  const handleSave = async () => {
    if (!title.trim()) return
    try {
      if (isEditing) {
        await updateProject(currentProject.id, title.trim(), genre, description.trim())
        addToast('Proiect actualizat cu succes.', 'success')
      } else {
        await createProject(title.trim(), genre, description.trim())
        addToast('Proiect creat cu succes.', 'success')
      }
      handleClose()
    } catch {
      addToast('Eroare la salvarea proiectului.', 'error')
    }
  }

  return (
    <Dialog
      open={true}
      onClose={handleClose}
      title={isEditing ? `${ro.actions.edit} proiect` : ro.sidebar.newProject}
    >
      <div className="flex flex-col gap-4">
        <Input
          label={ro.project.title}
          value={title}
          onChange={setTitle}
          placeholder="Titlul proiectului..."
        />
        <Select
          label={ro.project.genre}
          value={genre}
          onChange={setGenre}
          options={genreOptions}
        />
        <Textarea
          label={ro.project.description}
          value={description}
          onChange={setDescription}
          placeholder="O scurta descriere a proiectului..."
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
