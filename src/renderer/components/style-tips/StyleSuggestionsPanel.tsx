import React from 'react'
import { useCorpusStore } from '../../stores/useCorpusStore'
import { ro } from '../../i18n/ro'

const tips = [
  {
    title: '"Show, don\'t tell" - camera pe umar',
    description: 'Arata actiunile si emotiile prin detalii concrete, nu prin explicatii directe.',
  },
  {
    title: 'Foloseste cele 6 simturi',
    description: 'Vaz, auz, miros, gust, atingere si simt interior - fiecare scena trebuie sa implice cel putin 3.',
  },
  {
    title: 'Dialoguri autentice',
    description: 'Dialogurile reflecta educatia si profesia personajelor. Fiecare personaj vorbeste diferit.',
  },
  {
    title: 'Scene de 1300-2000 cuvinte cu obiectiv clar',
    description: 'Fiecare scena are un obiectiv narativ precis si se incadreaza in limita de cuvinte.',
  },
  {
    title: 'Putine adverbe si adjective',
    description: 'Foloseste verbe si substantive puternice in loc de adverbe si adjective excesive.',
  },
  {
    title: 'Fiecare scena avanseaza narativa',
    description: 'Daca o scena nu impinge povestea inainte sau nu dezvolta un personaj, elimina-o.',
  },
]

export function StyleSuggestionsPanel() {
  const documents = useCorpusStore((s) => s.documents)

  const relevantDocs = documents.filter(
    (d) => d.category === 'Sfaturi' || d.category === 'Scriere creativa' || d.category === 'Storytelling',
  )

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-sm font-semibold text-text">{ro.panels.styleTips}</h3>

      {tips.map((tip, i) => (
        <div key={i} className="p-3 bg-surface rounded-lg border border-border">
          <h4 className="text-sm font-medium text-primary mb-1">{tip.title}</h4>
          <p className="text-xs text-text-secondary leading-relaxed">{tip.description}</p>
        </div>
      ))}

      {relevantDocs.length > 0 && (
        <div className="mt-2">
          <h4 className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
            Documente relevante din biblioteca
          </h4>
          {relevantDocs.map((doc) => (
            <div key={doc.id} className="text-xs text-primary hover:underline cursor-pointer py-0.5">
              {doc.filename}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
