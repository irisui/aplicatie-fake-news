import React, { useEffect } from 'react'
import { useProjectStore } from '../../stores/useProjectStore'
import { useCharacterStore } from '../../stores/useCharacterStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { Button } from '../ui/Button'

export function Sidebar() {
  const {
    projects,
    currentProject,
    setCurrentProject,
    chapters,
    currentChapter,
    setCurrentChapter,
    scenes,
    currentScene,
    setCurrentScene,
  } = useProjectStore()

  const loadCharacters = useCharacterStore((s) => s.loadCharacters)
  const { setShowProjectForm, setShowChapterForm, setShowSceneForm, setShowDeleteConfirm } = useUIStore()

  useEffect(() => {
    if (currentProject) {
      loadCharacters(currentProject.id)
    }
  }, [currentProject?.id])

  return (
    <aside className="w-[280px] h-full bg-sidebar text-sidebar-text flex flex-col overflow-hidden">
      {/* App title */}
      <div className="px-4 py-4 border-b border-white/10">
        <h1 className="text-lg font-bold tracking-tight">{ro.app.title}</h1>
      </div>

      {/* Projects section */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        <div className="flex items-center justify-between px-2 mb-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-sidebar-text/60">
            {ro.sidebar.projects}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowProjectForm(true)}
            className="!text-sidebar-text/80 hover:!text-sidebar-text !text-xs"
          >
            + {ro.sidebar.newProject}
          </Button>
        </div>

        {projects.length === 0 && (
          <p className="px-2 py-2 text-xs text-sidebar-text/50">{ro.messages.noProjects}</p>
        )}

        {projects.map((project) => (
          <div key={project.id}>
            <div
              className={`flex items-center justify-between px-3 py-1.5 rounded cursor-pointer text-sm
                ${currentProject?.id === project.id ? 'bg-sidebar-active' : 'hover:bg-sidebar-hover'}`}
              onClick={() => setCurrentProject(project)}
            >
              <span className="truncate flex-1">{project.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setShowDeleteConfirm({ type: 'project', id: project.id, name: project.title })
                }}
                className="text-sidebar-text/40 hover:text-danger text-xs ml-1 cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Chapters under selected project */}
            {currentProject?.id === project.id && (
              <div className="ml-3 mt-1">
                <div className="flex items-center justify-between px-2 mb-1">
                  <span className="text-xs text-sidebar-text/50">{ro.sidebar.chapters}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowChapterForm(true)}
                    className="!text-sidebar-text/70 !text-xs !px-1.5 !py-0.5"
                  >
                    + {ro.sidebar.newChapter}
                  </Button>
                </div>

                {chapters.length === 0 && (
                  <p className="px-2 py-1 text-xs text-sidebar-text/40">{ro.messages.noChapters}</p>
                )}

                {chapters.map((chapter) => (
                  <div key={chapter.id}>
                    <div
                      className={`flex items-center justify-between px-2 py-1 rounded cursor-pointer text-xs
                        ${currentChapter?.id === chapter.id ? 'bg-sidebar-active' : 'hover:bg-sidebar-hover'}`}
                      onClick={() => setCurrentChapter(chapter)}
                    >
                      <span className="truncate flex-1">{chapter.title}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          setShowDeleteConfirm({ type: 'chapter', id: chapter.id, name: chapter.title })
                        }}
                        className="text-sidebar-text/40 hover:text-danger text-xs ml-1 cursor-pointer"
                      >
                        ×
                      </button>
                    </div>

                    {/* Scenes under selected chapter */}
                    {currentChapter?.id === chapter.id && (
                      <div className="ml-3 mt-0.5">
                        <div className="flex items-center justify-between px-1 mb-0.5">
                          <span className="text-xs text-sidebar-text/40">{ro.sidebar.scenes}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowSceneForm(true)}
                            className="!text-sidebar-text/60 !text-xs !px-1 !py-0"
                          >
                            + {ro.sidebar.newScene}
                          </Button>
                        </div>

                        {scenes.length === 0 && (
                          <p className="px-1 py-1 text-xs text-sidebar-text/30">{ro.messages.noScenes}</p>
                        )}

                        {scenes.map((scene) => (
                          <div
                            key={scene.id}
                            className={`flex items-center justify-between px-2 py-1 rounded cursor-pointer text-xs
                              ${currentScene?.id === scene.id ? 'bg-sidebar-active text-white' : 'hover:bg-sidebar-hover text-sidebar-text/80'}`}
                            onClick={() => setCurrentScene(scene)}
                          >
                            <span className="truncate flex-1">{scene.title}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setShowDeleteConfirm({ type: 'scene', id: scene.id, name: scene.title })
                              }}
                              className="text-sidebar-text/40 hover:text-danger text-xs ml-1 cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </aside>
  )
}
