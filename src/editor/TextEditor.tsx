import React, { useEffect, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Highlight from '@tiptap/extension-highlight'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import TextAlign from '@tiptap/extension-text-align'
import TextStyle from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import { useAppStore } from '../store/useAppStore'
import { HANDWRITING_FONTS } from '../utils/handwriting'
import { evaluateMathExpression } from '../utils/mathSolver'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code,
  Table as TableIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Sparkles,
  Calculator
} from 'lucide-react'

export const TextEditor: React.FC = () => {
  const { activeNote, activePageIndex, mode, saveActiveNote, setStatusMessage } = useAppStore()
  const page = activeNote?.pages[activePageIndex]

  // Handwriting settings
  const [handwritingEnabled, setHandwritingEnabled] = useState(false)
  const [selectedFont, setSelectedFont] = useState(HANDWRITING_FONTS[0].id)
  const [naturalness, setNaturalness] = useState(70)
  const [slant, setSlant] = useState(0)
  const [lastMathResult, setLastMathResult] = useState<string | null>(null)

  const activeFontObj = HANDWRITING_FONTS.find(f => f.id === selectedFont) || HANDWRITING_FONTS[0]

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] }
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color
    ],
    content: page?.textDoc || `<h1>${activeNote?.title || 'Untitled Note'}</h1><p>Start typing your thoughts here...</p>`,
    onUpdate: ({ editor }) => {
      const json = editor.getJSON()
      if (activeNote && activeNote.pages[activePageIndex]) {
        activeNote.pages[activePageIndex].textDoc = json
      }

      // Check for typed math expression, e.g. "24*7=" or "12*(3+4)="
      const text = editor.getText()
      const match = text.match(/([a-zA-Z0-9_\s\+\-\*\/\^\(\)\.]+=)$/)
      if (match) {
        const expr = match[1]
        const res = evaluateMathExpression(expr)
        if (res) {
          setLastMathResult(res.answer)
          setStatusMessage(`Math: ${res.fullEquation}`)
        }
      }
    },
    onBlur: () => {
      saveActiveNote()
    }
  })

  // Synchronize when page or note switches
  useEffect(() => {
    if (editor && page) {
      if (page.textDoc) {
        editor.commands.setContent(page.textDoc)
      } else {
        editor.commands.setContent(`<h1>${activeNote?.title || 'Untitled Note'}</h1><p></p>`)
      }
    }
  }, [activeNote?.id, activePageIndex, editor])

  if (!editor) return null

  const isDarkDotted = page?.background.type === 'dotted' && (page.background as any).color === '#050814'

  return (
    <div
      className={`flex flex-col h-full w-full overflow-hidden ${
        isDarkDotted ? 'bg-dark-dotted text-slate-100' : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
      }`}
    >
      {/* Rich Text & Handwriting Formatting Bar */}
      {mode === 'type' && (
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 overflow-x-auto flex-shrink-0 select-none">
          {/* Handwriting Mode Toggle */}
          <button
            onClick={() => setHandwritingEnabled(!handwritingEnabled)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
              handwritingEnabled
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300'
            }`}
            title="Handwriting Text Engine (Natural character variation)"
          >
            <span>✍️ Handwriting {handwritingEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* Font Picker */}
          {handwritingEnabled && (
            <div className="flex items-center gap-1.5 pl-1">
              <select
                value={selectedFont}
                onChange={(e) => setSelectedFont(e.target.value)}
                className="text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1 outline-none text-slate-800 dark:text-slate-200"
              >
                {HANDWRITING_FONTS.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <span>Variation:</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={naturalness}
                  onChange={(e) => setNaturalness(parseInt(e.target.value, 10))}
                  className="w-14 h-1.5 accent-indigo-600"
                  title={`Naturalness: ${naturalness}%`}
                />
              </div>
            </div>
          )}

          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1" />

          {/* Formatting buttons */}
          <button
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('bold') ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Bold (Ctrl+B)"
          >
            <Bold size={16} />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('italic') ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Italic (Ctrl+I)"
          >
            <Italic size={16} />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('underline') ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Underline (Ctrl+U)"
          >
            <UnderlineIcon size={16} />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('strike') ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Strikethrough"
          >
            <Strikethrough size={16} />
          </button>

          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1" />

          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('heading', { level: 1 }) ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Heading 1 (#)"
          >
            <Heading1 size={16} />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('heading', { level: 2 }) ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Heading 2 (##)"
          >
            <Heading2 size={16} />
          </button>

          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1" />

          <button
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('bulletList') ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Bullet List (-)"
          >
            <List size={16} />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('taskList') ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Task List ([])"
          >
            <CheckSquare size={16} />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 ${
              editor.isActive('codeBlock') ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600' : ''
            }`}
            title="Code Block"
          >
            <Code size={16} />
          </button>

          {/* Math answer quick-insert pill */}
          {lastMathResult && (
            <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-mono">
              <Calculator size={13} />
              <span>= {lastMathResult}</span>
              <button
                onClick={() => {
                  editor.chain().focus().insertContent(` ${lastMathResult}`).run()
                  setLastMathResult(null)
                }}
                className="underline font-bold hover:text-white"
              >
                Insert
              </button>
            </div>
          )}
        </div>
      )}

      {/* Editor Content Area */}
      <div className="flex-1 overflow-y-auto px-12 py-8 max-w-4xl mx-auto w-full">
        <div
          style={{
            fontFamily: handwritingEnabled ? activeFontObj.fontFamily : 'inherit',
            fontSize: handwritingEnabled ? '1.35rem' : 'inherit',
            lineHeight: handwritingEnabled ? '2.1rem' : '1.7rem',
            letterSpacing: handwritingEnabled ? '0.04em' : 'normal'
          }}
        >
          <EditorContent editor={editor} className="min-h-full" />
        </div>
      </div>
    </div>
  )
}
