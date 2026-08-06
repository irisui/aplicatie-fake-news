import { create } from 'zustand'
import type { Character } from '../types/models'

interface CharacterState {
  characters: Character[]
  currentCharacter: Character | null
  loadCharacters: (projectId: number) => Promise<void>
  setCurrentCharacter: (character: Character | null) => void
  createCharacter: (projectId: number, data: Omit<Character, 'id' | 'project_id'>) => Promise<void>
  updateCharacter: (id: number, data: Partial<Omit<Character, 'id' | 'project_id'>>) => Promise<void>
  deleteCharacter: (id: number, projectId: number) => Promise<void>
}

export const useCharacterStore = create<CharacterState>((set, get) => ({
  characters: [],
  currentCharacter: null,

  loadCharacters: async (projectId) => {
    const characters = await window.api.getCharacters(projectId)
    set({ characters })
  },

  setCurrentCharacter: (character) => set({ currentCharacter: character }),

  createCharacter: async (projectId, data) => {
    await window.api.createCharacter(projectId, data)
    await get().loadCharacters(projectId)
  },

  updateCharacter: async (id, data) => {
    const updated = await window.api.updateCharacter(id, data)
    if (get().currentCharacter?.id === id) {
      set({ currentCharacter: updated })
    }
    const char = get().characters.find(c => c.id === id)
    if (char) await get().loadCharacters(char.project_id)
  },

  deleteCharacter: async (id, projectId) => {
    await window.api.deleteCharacter(id)
    if (get().currentCharacter?.id === id) {
      set({ currentCharacter: null })
    }
    await get().loadCharacters(projectId)
  },
}))
