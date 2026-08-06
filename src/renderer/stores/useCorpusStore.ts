import { create } from 'zustand'
import type { CorpusDocument } from '../types/models'

interface CorpusState {
  documents: CorpusDocument[]
  currentDocument: CorpusDocument | null
  isImporting: boolean
  selectedCategory: string
  loadDocuments: () => Promise<void>
  setCurrentDocument: (doc: CorpusDocument | null) => void
  viewDocument: (id: number) => Promise<void>
  importFromFolder: (folderPath: string) => Promise<{ imported: number; skipped: number; errors: string[] }>
  setSelectedCategory: (category: string) => void
}

export const useCorpusStore = create<CorpusState>((set, get) => ({
  documents: [],
  currentDocument: null,
  isImporting: false,
  selectedCategory: 'Toate',

  loadDocuments: async () => {
    const documents = await window.api.getCorpusDocuments()
    set({ documents })
  },

  setCurrentDocument: (doc) => set({ currentDocument: doc }),

  viewDocument: async (id) => {
    const doc = await window.api.getCorpusDocument(id)
    set({ currentDocument: doc })
  },

  importFromFolder: async (folderPath) => {
    set({ isImporting: true })
    try {
      const result = await window.api.importCorpus(folderPath)
      await get().loadDocuments()
      return result
    } finally {
      set({ isImporting: false })
    }
  },

  setSelectedCategory: (category) => set({ selectedCategory: category }),
}))
