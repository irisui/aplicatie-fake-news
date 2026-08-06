export interface Project {
  id: number
  title: string
  genre: string
  description: string
  created_at: string
  updated_at: string
}

export interface Chapter {
  id: number
  project_id: number
  title: string
  order_index: number
}

export interface Scene {
  id: number
  chapter_id: number
  title: string
  content: string
  word_count: number
  objective: string
  status: 'draft' | 'revision' | 'done'
  order_index: number
  created_at: string
  updated_at: string
}

export interface Character {
  id: number
  project_id: number
  name: string
  physical_traits: string
  personality: string
  history: string
  role: string
  notes: string
}

export interface Feedback {
  id: number
  scene_id: number
  rating: number
  notes: string
  created_at: string
}

export interface CorpusDocument {
  id: number
  filename: string
  content_text?: string
  category: string
  imported_at: string
}
