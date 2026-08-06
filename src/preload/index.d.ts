import type { Project, Chapter, Scene, Character, Feedback, CorpusDocument } from '../renderer/types/models'

interface ImportResult {
  imported: number
  skipped: number
  errors: string[]
}

interface ElectronAPI {
  getProjects(): Promise<Project[]>
  createProject(title: string, genre: string, description: string): Promise<Project>
  updateProject(id: number, title: string, genre: string, description: string): Promise<Project>
  deleteProject(id: number): Promise<void>

  getChapters(projectId: number): Promise<Chapter[]>
  createChapter(projectId: number, title: string): Promise<Chapter>
  updateChapter(id: number, title: string): Promise<Chapter>
  deleteChapter(id: number): Promise<void>
  reorderChapters(projectId: number, orderedIds: number[]): Promise<void>

  getScenes(chapterId: number): Promise<Scene[]>
  createScene(chapterId: number, title: string, objective: string): Promise<Scene>
  updateScene(id: number, data: Partial<Pick<Scene, 'title' | 'content' | 'word_count' | 'objective' | 'status'>>): Promise<Scene>
  deleteScene(id: number): Promise<void>
  reorderScenes(chapterId: number, orderedIds: number[]): Promise<void>

  getCharacters(projectId: number): Promise<Character[]>
  createCharacter(projectId: number, data: Omit<Character, 'id' | 'project_id'>): Promise<Character>
  updateCharacter(id: number, data: Partial<Omit<Character, 'id' | 'project_id'>>): Promise<Character>
  deleteCharacter(id: number): Promise<void>

  getFeedback(sceneId: number): Promise<Feedback[]>
  createFeedback(sceneId: number, rating: number, notes: string): Promise<Feedback>

  getCorpusDocuments(): Promise<CorpusDocument[]>
  getCorpusDocument(id: number): Promise<CorpusDocument>
  importCorpus(folderPath: string): Promise<ImportResult>

  selectFolder(): Promise<string | null>
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
