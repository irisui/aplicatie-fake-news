import React, { useEffect } from 'react'
import { AppLayout } from './components/layout/AppLayout'
import { useProjectStore } from './stores/useProjectStore'
import { useCorpusStore } from './stores/useCorpusStore'

export function App() {
  const loadProjects = useProjectStore((s) => s.loadProjects)
  const loadDocuments = useCorpusStore((s) => s.loadDocuments)

  useEffect(() => {
    loadProjects()
    loadDocuments()
  }, [])

  return <AppLayout />
}
