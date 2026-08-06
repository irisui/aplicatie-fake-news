import React from 'react'
import { useProjectStore } from '../../stores/useProjectStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { SceneEditor } from '../editor/SceneEditor'
import { ProjectForm } from '../projects/ProjectForm'
import { ChapterForm } from '../chapters/ChapterForm'
import { SceneForm } from '../scenes/SceneForm'
import { CharacterForm } from '../characters/CharacterForm'
import { DeleteConfirm } from './DeleteConfirm'

export function MainArea() {
  const currentScene = useProjectStore((s) => s.currentScene)
  const {
    showProjectForm,
    showChapterForm,
    showSceneForm,
    showCharacterForm,
    showDeleteConfirm,
  } = useUIStore()

  return (
    <main className="flex-1 h-full flex flex-col overflow-hidden bg-surface">
      {currentScene ? (
        <SceneEditor />
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-text-secondary text-lg">{ro.editor.selectScene}</p>
        </div>
      )}

      {/* Dialog forms */}
      {showProjectForm && <ProjectForm />}
      {showChapterForm && <ChapterForm />}
      {showSceneForm && <SceneForm />}
      {showCharacterForm && <CharacterForm />}
      {showDeleteConfirm && <DeleteConfirm />}
    </main>
  )
}
