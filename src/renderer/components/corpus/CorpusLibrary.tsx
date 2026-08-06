import React from 'react'
import { useCorpusStore } from '../../stores/useCorpusStore'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { Button } from '../ui/Button'

export function CorpusLibrary() {
  const {
    documents,
    currentDocument,
    isImporting,
    selectedCategory,
    importFromFolder,
    setSelectedCategory,
    viewDocument,
    setCurrentDocument,
  } = useCorpusStore()
  const addToast = useUIStore((s) => s.addToast)

  const handleImport = async () => {
    try {
      const result = await importFromFolder(ro.corpus.defaultPath)
      addToast(`Importat: ${result.imported}, Sarit: ${result.skipped}`, 'success')
      if (result.errors.length > 0) {
        addToast(`Erori: ${result.errors.length}`, 'error')
      }
    } catch {
      addToast('Eroare la importarea fisierelor.', 'error')
    }
  }

  const filteredDocs = selectedCategory === 'Toate'
    ? documents
    : documents.filter((d) => d.category === selectedCategory)

  // If viewing a document, show its content
  if (currentDocument) {
    return (
      <div className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" onClick={() => setCurrentDocument(null)}>
          &larr; Inapoi la lista
        </Button>
        <h3 className="text-sm font-semibold text-text">{currentDocument.filename}</h3>
        <span className="text-xs text-text-secondary">{currentDocument.category}</span>
        <div className="mt-2 p-3 bg-surface rounded border border-border text-sm text-text
          max-h-[60vh] overflow-y-auto whitespace-pre-wrap leading-relaxed">
          {currentDocument.content_text || 'Continutul nu este disponibil.'}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <Button size="sm" onClick={handleImport} disabled={isImporting}>
        {isImporting ? ro.corpus.importing : ro.corpus.importFolder}
      </Button>

      {/* Category filter */}
      <div className="flex flex-wrap gap-1">
        {ro.corpus.categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-2 py-0.5 rounded text-xs cursor-pointer transition-colors
              ${selectedCategory === cat
                ? 'bg-primary text-white'
                : 'bg-border text-text-secondary hover:text-text'
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Document list */}
      {filteredDocs.length === 0 && (
        <p className="text-sm text-text-secondary">{ro.corpus.noDocuments}</p>
      )}

      {filteredDocs.map((doc) => (
        <div
          key={doc.id}
          onClick={() => viewDocument(doc.id)}
          className="p-2 bg-surface rounded border border-border cursor-pointer
            hover:border-primary/40 transition-colors"
        >
          <p className="text-sm text-text truncate">{doc.filename}</p>
          <span className="text-xs text-text-secondary">{doc.category}</span>
        </div>
      ))}
    </div>
  )
}
