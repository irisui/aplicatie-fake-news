import { create } from 'zustand'

type RightPanelTab = 'characters' | 'styleTips' | 'corpus' | 'continuation' | 'feedback'

interface UIState {
  rightPanelOpen: boolean
  rightPanelTab: RightPanelTab
  showProjectForm: boolean
  showChapterForm: boolean
  showSceneForm: boolean
  showCharacterForm: boolean
  showDeleteConfirm: { type: string; id: number; name: string } | null
  toasts: { id: number; message: string; type: 'success' | 'error' | 'info' }[]

  toggleRightPanel: () => void
  setRightPanelTab: (tab: RightPanelTab) => void
  setShowProjectForm: (show: boolean) => void
  setShowChapterForm: (show: boolean) => void
  setShowSceneForm: (show: boolean) => void
  setShowCharacterForm: (show: boolean) => void
  setShowDeleteConfirm: (confirm: { type: string; id: number; name: string } | null) => void
  addToast: (message: string, type: 'success' | 'error' | 'info') => void
  removeToast: (id: number) => void
}

let toastId = 0

export const useUIStore = create<UIState>((set, get) => ({
  rightPanelOpen: true,
  rightPanelTab: 'characters',
  showProjectForm: false,
  showChapterForm: false,
  showSceneForm: false,
  showCharacterForm: false,
  showDeleteConfirm: null,
  toasts: [],

  toggleRightPanel: () => set(s => ({ rightPanelOpen: !s.rightPanelOpen })),
  setRightPanelTab: (tab) => set({ rightPanelTab: tab, rightPanelOpen: true }),
  setShowProjectForm: (show) => set({ showProjectForm: show }),
  setShowChapterForm: (show) => set({ showChapterForm: show }),
  setShowSceneForm: (show) => set({ showSceneForm: show }),
  setShowCharacterForm: (show) => set({ showCharacterForm: show }),
  setShowDeleteConfirm: (confirm) => set({ showDeleteConfirm: confirm }),

  addToast: (message, type) => {
    const id = ++toastId
    set(s => ({ toasts: [...s.toasts, { id, message, type }] }))
    setTimeout(() => get().removeToast(id), 4000)
  },

  removeToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}))
