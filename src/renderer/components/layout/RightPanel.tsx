import React from 'react'
import { useUIStore } from '../../stores/useUIStore'
import { ro } from '../../i18n/ro'
import { CharacterList } from '../characters/CharacterList'
import { StyleSuggestionsPanel } from '../style-tips/StyleSuggestionsPanel'
import { CorpusLibrary } from '../corpus/CorpusLibrary'
import { StoryContinuation } from '../continuation/StoryContinuation'
import { FeedbackPanel } from '../feedback/FeedbackPanel'

const tabs = [
  { key: 'characters' as const, label: ro.panels.characters },
  { key: 'styleTips' as const, label: ro.panels.styleTips },
  { key: 'corpus' as const, label: ro.panels.corpus },
  { key: 'continuation' as const, label: ro.panels.continuation },
  { key: 'feedback' as const, label: ro.panels.feedback },
]

const tabComponents: Record<string, React.ReactNode> = {
  characters: <CharacterList />,
  styleTips: <StyleSuggestionsPanel />,
  corpus: <CorpusLibrary />,
  continuation: <StoryContinuation />,
  feedback: <FeedbackPanel />,
}

export function RightPanel() {
  const { rightPanelOpen, rightPanelTab, toggleRightPanel, setRightPanelTab } = useUIStore()

  return (
    <div className="relative flex h-full">
      {/* Toggle button */}
      <button
        onClick={toggleRightPanel}
        className="absolute -left-6 top-1/2 -translate-y-1/2 z-10 w-6 h-12
          bg-border hover:bg-text-secondary/20 rounded-l flex items-center justify-center
          text-text-secondary text-xs cursor-pointer"
      >
        {rightPanelOpen ? '\u25B6' : '\u25C0'}
      </button>

      {rightPanelOpen && (
        <aside className="w-[320px] h-full bg-surface-alt border-l border-border flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-border overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setRightPanelTab(tab.key)}
                className={`px-3 py-2 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors
                  ${rightPanelTab === tab.key
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-text-secondary hover:text-text'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Active tab content */}
          <div className="flex-1 overflow-y-auto p-3">
            {tabComponents[rightPanelTab]}
          </div>
        </aside>
      )}
    </div>
  )
}
