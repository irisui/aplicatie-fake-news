import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import CharacterCount from '@tiptap/extension-character-count'
import Typography from '@tiptap/extension-typography'
import { useProjectStore } from '../../stores/useProjectStore'
import { ro } from '../../i18n/ro'
import { EditorToolbar } from './EditorToolbar'
import { WordCounter } from './WordCounter'

export function SceneEditor() {
  const currentScene = useProjectStore((s) => s.currentScene)
  const updateScene = useProjectStore((s) => s.updateScene)
  const [isSaving, setIsSaving] = useState(false)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sceneIdRef = useRef<number | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: ro.editor.placeholder }),
      CharacterCount,
      Typography,
    ],
    content: currentScene?.content || '',
    onUpdate: ({ editor }) => {
      scheduleSave(editor.getHTML(), editor.storage.characterCount.words())
    },
  })

  const scheduleSave = useCallback(
    (html: string, words: number) => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = setTimeout(async () => {
        if (!currentScene) return
        setIsSaving(true)
        try {
          await updateScene(currentScene.id, {
            content: html,
            word_count: words,
          })
        } finally {
          setIsSaving(false)
        }
      }, 2000)
    },
    [currentScene, updateScene],
  )

  // When scene changes, update editor content
  useEffect(() => {
    if (!editor) return
    if (currentScene && currentScene.id !== sceneIdRef.current) {
      sceneIdRef.current = currentScene.id
      editor.commands.setContent(currentScene.content || '')
    }
  }, [currentScene?.id, editor])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
    }
  }, [])

  const wordCount = editor?.storage.characterCount.words() ?? 0

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <EditorToolbar editor={editor} />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto">
          <EditorContent editor={editor} />
        </div>
      </div>
      <WordCounter wordCount={wordCount} isSaving={isSaving} />
    </div>
  )
}
