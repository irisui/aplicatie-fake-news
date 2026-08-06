import { create } from 'zustand'
import type { Project, Chapter, Scene } from '../types/models'

interface ProjectState {
  projects: Project[]
  currentProject: Project | null
  chapters: Chapter[]
  currentChapter: Chapter | null
  scenes: Scene[]
  currentScene: Scene | null

  loadProjects: () => Promise<void>
  setCurrentProject: (project: Project | null) => Promise<void>
  createProject: (title: string, genre: string, description: string) => Promise<void>
  updateProject: (id: number, title: string, genre: string, description: string) => Promise<void>
  deleteProject: (id: number) => Promise<void>

  loadChapters: (projectId: number) => Promise<void>
  setCurrentChapter: (chapter: Chapter | null) => Promise<void>
  createChapter: (projectId: number, title: string) => Promise<void>
  updateChapter: (id: number, title: string) => Promise<void>
  deleteChapter: (id: number) => Promise<void>

  loadScenes: (chapterId: number) => Promise<void>
  setCurrentScene: (scene: Scene | null) => void
  createScene: (chapterId: number, title: string, objective: string) => Promise<void>
  updateScene: (id: number, data: Partial<Scene>) => Promise<void>
  deleteScene: (id: number) => Promise<void>
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  chapters: [],
  currentChapter: null,
  scenes: [],
  currentScene: null,

  loadProjects: async () => {
    const projects = await window.api.getProjects()
    set({ projects })
  },

  setCurrentProject: async (project) => {
    set({ currentProject: project, currentChapter: null, currentScene: null, scenes: [] })
    if (project) {
      const chapters = await window.api.getChapters(project.id)
      set({ chapters })
    } else {
      set({ chapters: [] })
    }
  },

  createProject: async (title, genre, description) => {
    await window.api.createProject(title, genre, description)
    await get().loadProjects()
  },

  updateProject: async (id, title, genre, description) => {
    const updated = await window.api.updateProject(id, title, genre, description)
    await get().loadProjects()
    if (get().currentProject?.id === id) {
      set({ currentProject: updated })
    }
  },

  deleteProject: async (id) => {
    await window.api.deleteProject(id)
    if (get().currentProject?.id === id) {
      set({ currentProject: null, chapters: [], currentChapter: null, scenes: [], currentScene: null })
    }
    await get().loadProjects()
  },

  loadChapters: async (projectId) => {
    const chapters = await window.api.getChapters(projectId)
    set({ chapters })
  },

  setCurrentChapter: async (chapter) => {
    set({ currentChapter: chapter, currentScene: null })
    if (chapter) {
      const scenes = await window.api.getScenes(chapter.id)
      set({ scenes })
    } else {
      set({ scenes: [] })
    }
  },

  createChapter: async (projectId, title) => {
    await window.api.createChapter(projectId, title)
    await get().loadChapters(projectId)
  },

  updateChapter: async (id, title) => {
    await window.api.updateChapter(id, title)
    const project = get().currentProject
    if (project) await get().loadChapters(project.id)
  },

  deleteChapter: async (id) => {
    await window.api.deleteChapter(id)
    if (get().currentChapter?.id === id) {
      set({ currentChapter: null, scenes: [], currentScene: null })
    }
    const project = get().currentProject
    if (project) await get().loadChapters(project.id)
  },

  loadScenes: async (chapterId) => {
    const scenes = await window.api.getScenes(chapterId)
    set({ scenes })
  },

  setCurrentScene: (scene) => set({ currentScene: scene }),

  createScene: async (chapterId, title, objective) => {
    await window.api.createScene(chapterId, title, objective)
    await get().loadScenes(chapterId)
  },

  updateScene: async (id, data) => {
    const updated = await window.api.updateScene(id, data)
    if (get().currentScene?.id === id) {
      set({ currentScene: updated })
    }
    const chapter = get().currentChapter
    if (chapter) await get().loadScenes(chapter.id)
  },

  deleteScene: async (id) => {
    await window.api.deleteScene(id)
    if (get().currentScene?.id === id) {
      set({ currentScene: null })
    }
    const chapter = get().currentChapter
    if (chapter) await get().loadScenes(chapter.id)
  },
}))
