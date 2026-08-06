import { ipcMain, dialog } from 'electron'
import * as db from './database'
import { importCorpusFromFolder } from './corpus-importer'

export function registerIpcHandlers(): void {
  // Projects
  ipcMain.handle('get-projects', () => db.getAllProjects())
  ipcMain.handle('create-project', (_, title: string, genre: string, description: string) =>
    db.createProject(title, genre, description))
  ipcMain.handle('update-project', (_, id: number, title: string, genre: string, description: string) =>
    db.updateProject(id, title, genre, description))
  ipcMain.handle('delete-project', (_, id: number) => db.deleteProject(id))

  // Chapters
  ipcMain.handle('get-chapters', (_, projectId: number) => db.getChaptersByProject(projectId))
  ipcMain.handle('create-chapter', (_, projectId: number, title: string) =>
    db.createChapter(projectId, title))
  ipcMain.handle('update-chapter', (_, id: number, title: string) => db.updateChapter(id, title))
  ipcMain.handle('delete-chapter', (_, id: number) => db.deleteChapter(id))
  ipcMain.handle('reorder-chapters', (_, projectId: number, orderedIds: number[]) =>
    db.reorderChapters(projectId, orderedIds))

  // Scenes
  ipcMain.handle('get-scenes', (_, chapterId: number) => db.getScenesByChapter(chapterId))
  ipcMain.handle('create-scene', (_, chapterId: number, title: string, objective: string) =>
    db.createScene(chapterId, title, objective))
  ipcMain.handle('update-scene', (_, id: number, data: { title?: string; content?: string; word_count?: number; objective?: string; status?: string }) =>
    db.updateScene(id, data))
  ipcMain.handle('delete-scene', (_, id: number) => db.deleteScene(id))
  ipcMain.handle('reorder-scenes', (_, chapterId: number, orderedIds: number[]) =>
    db.reorderScenes(chapterId, orderedIds))

  // Characters
  ipcMain.handle('get-characters', (_, projectId: number) => db.getCharactersByProject(projectId))
  ipcMain.handle('create-character', (_, projectId: number, data: { name: string; physical_traits?: string; personality?: string; history?: string; role?: string; notes?: string }) =>
    db.createCharacter(projectId, data))
  ipcMain.handle('update-character', (_, id: number, data: { name?: string; physical_traits?: string; personality?: string; history?: string; role?: string; notes?: string }) =>
    db.updateCharacter(id, data))
  ipcMain.handle('delete-character', (_, id: number) => db.deleteCharacter(id))

  // Feedback
  ipcMain.handle('get-feedback', (_, sceneId: number) => db.getFeedbackByScene(sceneId))
  ipcMain.handle('create-feedback', (_, sceneId: number, rating: number, notes: string) =>
    db.createFeedback(sceneId, rating, notes))

  // Corpus
  ipcMain.handle('get-corpus-documents', () => db.getAllCorpusDocuments())
  ipcMain.handle('get-corpus-document', (_, id: number) => db.getCorpusDocument(id))
  ipcMain.handle('import-corpus', (_, folderPath: string) => importCorpusFromFolder(folderPath))

  // File dialogs
  ipcMain.handle('select-folder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Selecteaza folderul cu documente'
    })
    return result.canceled ? null : result.filePaths[0]
  })
}
