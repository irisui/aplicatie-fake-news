import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Projects
  getProjects: () => ipcRenderer.invoke('get-projects'),
  createProject: (title: string, genre: string, description: string) =>
    ipcRenderer.invoke('create-project', title, genre, description),
  updateProject: (id: number, title: string, genre: string, description: string) =>
    ipcRenderer.invoke('update-project', id, title, genre, description),
  deleteProject: (id: number) => ipcRenderer.invoke('delete-project', id),

  // Chapters
  getChapters: (projectId: number) => ipcRenderer.invoke('get-chapters', projectId),
  createChapter: (projectId: number, title: string) =>
    ipcRenderer.invoke('create-chapter', projectId, title),
  updateChapter: (id: number, title: string) => ipcRenderer.invoke('update-chapter', id, title),
  deleteChapter: (id: number) => ipcRenderer.invoke('delete-chapter', id),
  reorderChapters: (projectId: number, orderedIds: number[]) =>
    ipcRenderer.invoke('reorder-chapters', projectId, orderedIds),

  // Scenes
  getScenes: (chapterId: number) => ipcRenderer.invoke('get-scenes', chapterId),
  createScene: (chapterId: number, title: string, objective: string) =>
    ipcRenderer.invoke('create-scene', chapterId, title, objective),
  updateScene: (id: number, data: Record<string, unknown>) =>
    ipcRenderer.invoke('update-scene', id, data),
  deleteScene: (id: number) => ipcRenderer.invoke('delete-scene', id),
  reorderScenes: (chapterId: number, orderedIds: number[]) =>
    ipcRenderer.invoke('reorder-scenes', chapterId, orderedIds),

  // Characters
  getCharacters: (projectId: number) => ipcRenderer.invoke('get-characters', projectId),
  createCharacter: (projectId: number, data: Record<string, unknown>) =>
    ipcRenderer.invoke('create-character', projectId, data),
  updateCharacter: (id: number, data: Record<string, unknown>) =>
    ipcRenderer.invoke('update-character', id, data),
  deleteCharacter: (id: number) => ipcRenderer.invoke('delete-character', id),

  // Feedback
  getFeedback: (sceneId: number) => ipcRenderer.invoke('get-feedback', sceneId),
  createFeedback: (sceneId: number, rating: number, notes: string) =>
    ipcRenderer.invoke('create-feedback', sceneId, rating, notes),

  // Corpus
  getCorpusDocuments: () => ipcRenderer.invoke('get-corpus-documents'),
  getCorpusDocument: (id: number) => ipcRenderer.invoke('get-corpus-document', id),
  importCorpus: (folderPath: string) => ipcRenderer.invoke('import-corpus', folderPath),

  // File dialogs
  selectFolder: () => ipcRenderer.invoke('select-folder')
}

contextBridge.exposeInMainWorld('api', api)
