import React, { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { TitleBar } from '../components/TitleBar'
import { Toolbar } from '../components/Toolbar'
import { Sidebar } from '../components/Sidebar'
import { RightPanel } from '../components/RightPanel'
import { StatusBar } from '../components/StatusBar'
import { CanvasEngine } from '../canvas/CanvasEngine'
import { TextEditor } from '../editor/TextEditor'
import { SettingsDialog } from '../components/SettingsDialog'
import { ShortcutsDialog } from '../components/ShortcutsDialog'
import { OnboardingTour } from '../components/OnboardingTour'
import { ScreenSnipModal } from '../components/ScreenSnipModal'
import { PrecisionZoomWindow } from '../canvas/PrecisionZoomWindow'
import { RadialMenu } from '../canvas/RadialMenu'
import { InkReplay } from '../canvas/InkReplay'
import { PresentationMode } from '../canvas/PresentationMode'
import { CommandPalette } from '../components/CommandPalette'
import { SmartActionBar } from '../canvas/SmartActionBar'
import { ScreenAnnotateOverlay } from '../components/ScreenAnnotateOverlay'
import { readClipboardImage } from '../services/clipboard'
import { loadPDFDocument } from '../pdf/pdfService'
import { ImageObject } from '../model/types'

export const App: React.FC = () => {
  const {
    init,
    activeNote,
    mode,
    saveActiveNote,
    addObject,
    createNote,
    setSidebarOpen,
    sidebarOpen,
    setStatusMessage,
    setSnipActive,
    setScreenAnnotateOpen,
    radialMenu,
    setRadialMenu,
    smartActionBar,
    setSmartActionBar,
    zoomWindowOpen,
    setZoomWindowOpen
  } = useAppStore()

  useEffect(() => {
    init()
  }, [init])

  // Periodic autosave (every 3 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      saveActiveNote()
    }, 3000)

    const handleBeforeUnload = () => {
      saveActiveNote()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    window.addEventListener('blur', handleBeforeUnload)

    return () => {
      clearInterval(interval)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      window.removeEventListener('blur', handleBeforeUnload)
    }
  }, [saveActiveNote])

  // Listen for IPC snip & overlay triggers
  useEffect(() => {
    if (typeof window !== 'undefined' && window.inkpad) {
      const cleanupSnip = window.inkpad.snip.onTrigger(async () => {
        try {
          const full = await window.inkpad.snip.captureFull()
          if (full) {
            setSnipActive(true, full)
          }
        } catch (e) {
          console.error(e)
        }
      })

      const cleanupOverlay = (window.inkpad.snip as any).onOverlayTrigger?.(() => {
        setScreenAnnotateOpen(true)
      })

      return () => {
        cleanupSnip?.()
        cleanupOverlay?.()
      }
    }
  }, [setSnipActive, setScreenAnnotateOpen])

  // Global paste handler (Ctrl+V) for images
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      if (mode === 'type') return

      const imgDataUrl = await readClipboardImage()
      if (imgDataUrl) {
        e.preventDefault()
        const newImg: ImageObject = {
          id: `pasted-${Date.now()}`,
          kind: 'image',
          assetId: `asset-${Date.now()}`,
          src: imgDataUrl,
          x: 150,
          y: 150,
          width: 350,
          height: 250,
          opacity: 1,
          transform: { x: 0, y: 0 },
          zIndex: Date.now()
        }
        addObject(newImg)
        setStatusMessage('Pasted image onto canvas')
      }
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [mode, addObject, setStatusMessage])

  // Drag and drop handling
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    if (files.length === 0) return

    for (const file of files) {
      const name = file.name.toLowerCase()

      // PDF
      if (name.endsWith('.pdf')) {
        const buffer = await file.arrayBuffer()
        const pdf = await loadPDFDocument(buffer)
        const note = await createNote('canvas', file.name.replace('.pdf', ''))

        for (let i = 0; i < pdf.numPages; i++) {
          const canvas = document.createElement('canvas')
          await pdf.renderPage(i, canvas)
          const dataUrl = canvas.toDataURL('image/png')

          if (i === 0) {
            note.pages[0].background = {
              type: 'pdf',
              assetId: `pdf-${i}`,
              pageIndex: i,
              src: dataUrl
            }
          } else {
            note.pages.push({
              id: `page-pdf-${i}-${Date.now()}`,
              size: { width: canvas.width, height: canvas.height },
              background: {
                type: 'pdf',
                assetId: `pdf-${i}`,
                pageIndex: i,
                src: dataUrl
              },
              textDoc: null,
              objects: [],
              viewport: { x: 0, y: 0, zoom: 1 }
            })
          }
        }
        await saveActiveNote()
        setStatusMessage(`Loaded PDF: ${pdf.numPages} pages`)
      }

      // Images (PNG, JPG, WEBP, BMP)
      else if (name.match(/\.(png|jpg|jpeg|webp|bmp)$/)) {
        const reader = new FileReader()
        reader.onload = () => {
          const src = reader.result as string
          const newImg: ImageObject = {
            id: `drop-${Date.now()}`,
            kind: 'image',
            assetId: `asset-${Date.now()}`,
            src,
            x: 100,
            y: 100,
            width: 400,
            height: 300,
            opacity: 1,
            transform: { x: 0, y: 0 },
            zIndex: Date.now()
          }
          addObject(newImg)
        }
        reader.readAsDataURL(file)
      }

      // Text / Markdown
      else if (name.endsWith('.txt') || name.endsWith('.md')) {
        await file.text()
        await createNote('document', file.name)
        setStatusMessage(`Imported ${file.name}`)
      }
    }
  }

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInput = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement

      if (e.ctrlKey && e.key === 'b') {
        e.preventDefault()
        setSidebarOpen(!sidebarOpen)
      } else if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault()
        setScreenAnnotateOpen(true)
      } else if (!isInput && (e.key === 'z' || e.key === 'Z') && !e.ctrlKey) {
        setZoomWindowOpen(!zoomWindowOpen)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [sidebarOpen, setSidebarOpen, setScreenAnnotateOpen, zoomWindowOpen, setZoomWindowOpen])

  return (
    <div
      className="flex flex-col h-screen w-screen overflow-hidden select-none bg-slate-900 text-slate-100"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {/* 1. Window Title Bar */}
      <TitleBar />

      {/* 2. Main Action Toolbar */}
      <Toolbar />

      {/* 3. Center Workspace: Sidebar + Canvas/TextEditor + RightPanel */}
      <div className="flex flex-1 w-full h-[calc(100vh-68px)] overflow-hidden relative">
        <Sidebar />

        <main className="flex-1 h-full relative overflow-hidden flex flex-col">
          {mode === 'type' && activeNote?.mode === 'document' ? (
            <TextEditor />
          ) : (
            <CanvasEngine />
          )}
        </main>

        <RightPanel />
      </div>

      {/* 4. Bottom Status Bar */}
      <StatusBar />

      {/* Precision Tools & Overlays */}
      <PrecisionZoomWindow />
      {radialMenu?.open && (
        <RadialMenu
          x={radialMenu.x}
          y={radialMenu.y}
          onClose={() => setRadialMenu(null)}
        />
      )}
      <InkReplay />
      <PresentationMode />
      <CommandPalette />
      {smartActionBar?.open && (
        <SmartActionBar
          x={smartActionBar.x}
          y={smartActionBar.y}
          objectId={smartActionBar.objectId}
          candidates={smartActionBar.candidates}
          alternatives={smartActionBar.alternatives}
          onSelectCandidate={smartActionBar.onSelectCandidate}
          onSelectAlternative={smartActionBar.onSelectAlternative}
          onMakeSquare={smartActionBar.onMakeSquare}
          onKeepOriginal={smartActionBar.onKeepOriginal}
          onReportWrong={smartActionBar.onReportWrong}
          onUndo={smartActionBar.onUndo}
          onClose={() => setSmartActionBar(null)}
        />
      )}
      <ScreenAnnotateOverlay />

      {/* Modals & Dialogs */}
      <SettingsDialog />
      <ShortcutsDialog />
      <OnboardingTour />
      <ScreenSnipModal />
    </div>
  )
}
