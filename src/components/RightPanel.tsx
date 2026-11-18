import React from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  Sliders,
  ListFilter,
  FileText,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  ChevronRight,
  Plus
} from 'lucide-react'
import { smoothStroke } from '../utils/smoothing'

export const RightPanel: React.FC = () => {
  const {
    rightPanelOpen,
    setRightPanelOpen,
    rightPanelTab,
    setRightPanelTab,
    activeNote,
    activePageIndex,
    setActivePageIndex,
    selectedObjectIds,
    updateObject,
    deleteSelectedObjects,
    reorderObject,
    addPage,
    deletePage
  } = useAppStore()

  if (!rightPanelOpen) return null

  const page = activeNote?.pages[activePageIndex]
  const selectedObj = page?.objects.find(o => selectedObjectIds.includes(o.id))

  // Re-smooth selected stroke
  const handleResmooth = () => {
    if (selectedObj && selectedObj.kind === 'stroke' && selectedObj.rawPoints) {
      const smoothed = smoothStroke(selectedObj.rawPoints, 75)
      updateObject(selectedObj.id, { points: smoothed, smoothing: 75 })
    }
  }

  return (
    <aside className="w-64 h-full bg-slate-50 dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col select-none flex-shrink-0 text-xs">
      {/* Header Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-2 py-1.5">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setRightPanelTab('properties')}
            className={`px-2 py-1 rounded font-medium ${
              rightPanelTab === 'properties'
                ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Properties
          </button>
          <button
            onClick={() => setRightPanelTab('annotations')}
            className={`px-2 py-1 rounded font-medium ${
              rightPanelTab === 'annotations'
                ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Markup ({page?.objects.length || 0})
          </button>
          <button
            onClick={() => setRightPanelTab('pdf')}
            className={`px-2 py-1 rounded font-medium ${
              rightPanelTab === 'pdf'
                ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Pages ({activeNote?.pages.length || 1})
          </button>
        </div>

        <button
          onClick={() => setRightPanelOpen(false)}
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {/* Tab 1: Properties */}
      {rightPanelTab === 'properties' && (
        <div className="p-3 flex-1 overflow-y-auto flex flex-col gap-4">
          {selectedObj ? (
            <div className="flex flex-col gap-3">
              <div className="font-semibold text-slate-700 dark:text-slate-300">
                Selected: <span className="uppercase text-blue-600">{selectedObj.kind}</span>
              </div>

              {/* Color picker */}
              {'color' in selectedObj && (
                <div>
                  <label className="text-slate-500 block mb-1">Color</label>
                  <input
                    type="color"
                    value={selectedObj.color || '#000000'}
                    onChange={(e) => updateObject(selectedObj.id, { color: e.target.value } as any)}
                    className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                  />
                </div>
              )}

              {/* Stroke Width */}
              {'width' in selectedObj && selectedObj.kind === 'stroke' && (
                <div>
                  <label className="text-slate-500 block mb-1">
                    Stroke Width: {selectedObj.width}px
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={selectedObj.width}
                    onChange={(e) =>
                      updateObject(selectedObj.id, { width: parseInt(e.target.value, 10) })
                    }
                    className="w-full h-1.5 accent-blue-600 cursor-pointer"
                  />
                </div>
              )}

              {/* Opacity */}
              {'opacity' in selectedObj && (
                <div>
                  <label className="text-slate-500 block mb-1">
                    Opacity: {Math.round((selectedObj.opacity ?? 1) * 100)}%
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={Math.round((selectedObj.opacity ?? 1) * 100)}
                    onChange={(e) =>
                      updateObject(selectedObj.id, { opacity: parseInt(e.target.value, 10) / 100 })
                    }
                    className="w-full h-1.5 accent-blue-600 cursor-pointer"
                  />
                </div>
              )}

              {/* Re-smooth stroke button */}
              {selectedObj.kind === 'stroke' && selectedObj.rawPoints && (
                <button
                  onClick={handleResmooth}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-semibold rounded border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100"
                >
                  <Sparkles size={14} />
                  <span>Re-smooth Selection</span>
                </button>
              )}

              {/* Z-order controls */}
              <div className="flex gap-2">
                <button
                  onClick={() => reorderObject(selectedObj.id, 'forward')}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-white dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100"
                  title="Bring Forward"
                >
                  <ArrowUp size={13} />
                  <span>Forward</span>
                </button>
                <button
                  onClick={() => reorderObject(selectedObj.id, 'backward')}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-white dark:bg-slate-800 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100"
                  title="Send Backward"
                >
                  <ArrowDown size={13} />
                  <span>Backward</span>
                </button>
              </div>

              {/* Delete Object */}
              <button
                onClick={deleteSelectedObjects}
                className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-red-50 dark:bg-red-950/40 text-red-600 font-semibold rounded border border-red-200 dark:border-red-800 hover:bg-red-100"
              >
                <Trash2 size={14} />
                <span>Delete Object</span>
              </button>
            </div>
          ) : (
            <div className="text-slate-400 italic text-center py-8">
              Select an object on the canvas to view and edit its properties.
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Annotations List */}
      {rightPanelTab === 'annotations' && (
        <div className="p-3 flex-1 overflow-y-auto flex flex-col gap-2">
          {page?.objects.length === 0 ? (
            <div className="text-slate-400 italic text-center py-8">No annotations yet.</div>
          ) : (
            page?.objects.map((obj, idx) => (
              <div
                key={obj.id}
                onClick={() => useAppStore.getState().selectObjects([obj.id])}
                className={`p-2 rounded border cursor-pointer flex items-center justify-between ${
                  selectedObjectIds.includes(obj.id)
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor:
                        'color' in obj ? (obj as any).color : 'strokeColor' in obj ? (obj as any).strokeColor : '#2563eb'
                    }}
                  />
                  <span className="font-medium truncate capitalize">
                    {idx + 1}. {obj.kind} {obj.kind === 'shape' ? `(${(obj as any).shapeType})` : ''}
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    useAppStore.getState().selectObjects([obj.id])
                    deleteSelectedObjects()
                  }}
                  className="p-1 text-slate-400 hover:text-red-500"
                  title="Delete"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Pages & Thumbnails */}
      {rightPanelTab === 'pdf' && (
        <div className="p-3 flex-1 overflow-y-auto flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Pages</span>
            <button
              onClick={addPage}
              className="flex items-center gap-1 px-2 py-1 bg-blue-600 text-white rounded text-xs font-semibold hover:bg-blue-700"
            >
              <Plus size={13} />
              <span>Add Page</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {activeNote?.pages.map((p, idx) => (
              <div
                key={p.id}
                onClick={() => setActivePageIndex(idx)}
                className={`relative aspect-[3/4] border-2 rounded-md p-1.5 flex flex-col justify-between cursor-pointer transition-all ${
                  activePageIndex === idx
                    ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-900/20 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-400'
                }`}
              >
                <div className="flex justify-between items-center text-[10px] text-slate-500">
                  <span className="font-bold">Page {idx + 1}</span>
                  {activeNote.pages.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        deletePage(idx)
                      }}
                      className="p-0.5 hover:text-red-500"
                      title="Delete Page"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>

                {/* Page miniature preview */}
                <div className="flex-1 flex items-center justify-center text-slate-400 text-[10px]">
                  {p.objects.length} markups
                </div>
              </div>
            ))}
          </div>

          {/* Paper Background & Template Selector */}
          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Paper Template</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() =>
                  useAppStore.getState().updatePageBackground(activePageIndex, {
                    type: 'dotted',
                    color: '#050814',
                    spacing: 24,
                    dotColor: '#38bdf8'
                  })
                }
                className={`p-2 rounded border text-left flex flex-col justify-between transition-all ${
                  page?.background.type === 'dotted' && (page?.background as any).color === '#050814'
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-300 font-semibold'
                    : 'border-slate-300 dark:border-slate-700 hover:border-slate-500 text-slate-400'
                }`}
              >
                <span className="text-[11px]">Dark Dotted</span>
                <span className="text-[9px] text-cyan-400/80">OLED Cyan Dots</span>
              </button>

              <button
                onClick={() =>
                  useAppStore.getState().updatePageBackground(activePageIndex, {
                    type: 'dotted',
                    color: '#ffffff',
                    spacing: 24,
                    dotColor: '#94a3b8'
                  })
                }
                className={`p-2 rounded border text-left flex flex-col justify-between transition-all ${
                  page?.background.type === 'dotted' && (page?.background as any).color === '#ffffff'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600 font-semibold'
                    : 'border-slate-300 dark:border-slate-700 hover:border-slate-500 text-slate-400'
                }`}
              >
                <span className="text-[11px]">Light Dotted</span>
                <span className="text-[9px] text-slate-500">24px Grid</span>
              </button>

              <button
                onClick={() =>
                  useAppStore.getState().updatePageBackground(activePageIndex, {
                    type: 'lined',
                    color: '#ffffff',
                    spacing: 32
                  })
                }
                className={`p-2 rounded border text-left flex flex-col justify-between transition-all ${
                  page?.background.type === 'lined'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600 font-semibold'
                    : 'border-slate-300 dark:border-slate-700 hover:border-slate-500 text-slate-400'
                }`}
              >
                <span className="text-[11px]">College Ruled</span>
                <span className="text-[9px] text-slate-500">32px Lines</span>
              </button>

              <button
                onClick={() =>
                  useAppStore.getState().updatePageBackground(activePageIndex, {
                    type: 'grid',
                    color: '#ffffff',
                    spacing: 24
                  })
                }
                className={`p-2 rounded border text-left flex flex-col justify-between transition-all ${
                  page?.background.type === 'grid'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-600 font-semibold'
                    : 'border-slate-300 dark:border-slate-700 hover:border-slate-500 text-slate-400'
                }`}
              >
                <span className="text-[11px]">Engineering Grid</span>
                <span className="text-[9px] text-slate-500">24px Squares</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}
