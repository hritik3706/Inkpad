import React, { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { X, Sliders, Moon, Sun, Laptop, ShieldCheck, Download, Upload, Trash2 } from 'lucide-react'
import { storageService } from '../services/storage'
import { createFullBackupZip, restoreBackupZip } from '../services/exportService'

export const SettingsDialog: React.FC = () => {
  const { settings, settingsOpen, setSettingsOpen, loadNotesList, setStatusMessage } = useAppStore()
  const [activeTab, setActiveTab] = useState<'general' | 'trackpad' | 'drawing' | 'data'>('general')
  const [currentSettings, setCurrentSettings] = useState(settings)

  if (!settingsOpen) return null

  const handleSave = async () => {
    await storageService.saveSettings(currentSettings)
    useAppStore.setState({ settings: currentSettings })

    // Apply theme
    if (currentSettings.theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else if (currentSettings.theme === 'light') {
      document.documentElement.classList.remove('dark')
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      document.documentElement.classList.toggle('dark', prefersDark)
    }

    setSettingsOpen(false)
    setStatusMessage('Settings saved')
  }

  const handleExportBackup = async () => {
    try {
      const zipBytes = await createFullBackupZip()
      if (typeof window !== 'undefined' && window.inkpad) {
        await window.inkpad.dialog.saveFile({
          defaultName: `inkpad_backup_${new Date().toISOString().slice(0, 10)}.zip`,
          data: zipBytes,
          filters: [{ name: 'Zip Archive', extensions: ['zip'] }]
        })
      } else {
        const blob = new Blob([zipBytes], { type: 'application/zip' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `inkpad_backup_${new Date().toISOString().slice(0, 10)}.zip`
        a.click()
      }
      setStatusMessage('Backup exported successfully')
    } catch (e: any) {
      console.error(e)
      setStatusMessage('Backup export failed')
    }
  }

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const buffer = await file.arrayBuffer()
      const count = await restoreBackupZip(buffer)
      await loadNotesList()
      setStatusMessage(`Restored ${count} notes from backup`)
      setSettingsOpen(false)
    } catch (e) {
      console.error(e)
      setStatusMessage('Backup restoration failed')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col text-xs text-slate-700 dark:text-slate-300">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold text-sm">
          <span>Settings</span>
          <button
            onClick={() => setSettingsOpen(false)}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 px-4 pt-2 gap-2">
          <button
            onClick={() => setActiveTab('general')}
            className={`pb-2 px-2 font-medium border-b-2 ${
              activeTab === 'general' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
            }`}
          >
            General
          </button>
          <button
            onClick={() => setActiveTab('trackpad')}
            className={`pb-2 px-2 font-medium border-b-2 ${
              activeTab === 'trackpad' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
            }`}
          >
            Trackpad
          </button>
          <button
            onClick={() => setActiveTab('drawing')}
            className={`pb-2 px-2 font-medium border-b-2 ${
              activeTab === 'drawing' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
            }`}
          >
            Drawing
          </button>
          <button
            onClick={() => setActiveTab('data')}
            className={`pb-2 px-2 font-medium border-b-2 ${
              activeTab === 'data' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'
            }`}
          >
            Data & Backup
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">
          {activeTab === 'general' && (
            <div className="flex flex-col gap-3">
              <div>
                <label className="font-semibold block mb-1">Theme</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentSettings({ ...currentSettings, theme: 'light' })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded border ${
                      currentSettings.theme === 'light'
                        ? 'border-blue-600 bg-blue-50 text-blue-600'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Sun size={14} /> Light
                  </button>
                  <button
                    onClick={() => setCurrentSettings({ ...currentSettings, theme: 'dark' })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded border ${
                      currentSettings.theme === 'dark'
                        ? 'border-blue-600 bg-blue-900/40 text-blue-400'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Moon size={14} /> Dark
                  </button>
                  <button
                    onClick={() => setCurrentSettings({ ...currentSettings, theme: 'system' })}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded border ${
                      currentSettings.theme === 'system'
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/40 text-blue-600'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Laptop size={14} /> System
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <span className="font-semibold block">Invert Page Background in Dark Mode</span>
                  <span className="text-slate-400 text-[11px]">Darkens paper while keeping ink colors intact</span>
                </div>
                <input
                  type="checkbox"
                  checked={currentSettings.invertDarkPage}
                  onChange={(e) =>
                    setCurrentSettings({ ...currentSettings, invertDarkPage: e.target.checked })
                  }
                  className="rounded text-blue-600"
                />
              </div>
            </div>
          )}

          {activeTab === 'trackpad' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between py-1">
                <div>
                  <span className="font-semibold block">Default Click-Lock Drawing</span>
                  <span className="text-slate-400 text-[11px]">Click to start, click to finish without holding down trackpad</span>
                </div>
                <input
                  type="checkbox"
                  checked={currentSettings.clickLock}
                  onChange={(e) =>
                    setCurrentSettings({ ...currentSettings, clickLock: e.target.checked })
                  }
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Two-Finger Scroll Action</label>
                <select
                  value={currentSettings.twoFingerScroll}
                  onChange={(e) =>
                    setCurrentSettings({ ...currentSettings, twoFingerScroll: e.target.value as any })
                  }
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="pan">Pan Canvas (Default)</option>
                  <option value="zoom">Zoom In/Out</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'drawing' && (
            <div className="flex flex-col gap-3">
              <div>
                <div className="flex justify-between">
                  <span className="font-semibold">Default Stabilization</span>
                  <span>{currentSettings.stabilization}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={currentSettings.stabilization}
                  onChange={(e) =>
                    setCurrentSettings({
                      ...currentSettings,
                      stabilization: parseInt(e.target.value, 10)
                    })
                  }
                  className="w-full accent-blue-600 mt-1"
                />
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <span className="font-semibold block">Shape Snapping ("Hold to Perfect")</span>
                  <span className="text-slate-400 text-[11px]">Automatically converts rough drawings into perfect shapes</span>
                </div>
                <input
                  type="checkbox"
                  checked={currentSettings.shapeSnapping}
                  onChange={(e) =>
                    setCurrentSettings({ ...currentSettings, shapeSnapping: e.target.checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <span className="font-semibold block">Simulated Velocity Pressure</span>
                  <span className="text-slate-400 text-[11px]">Slower trackpad movement draws thicker lines</span>
                </div>
                <input
                  type="checkbox"
                  checked={currentSettings.pressureSimulation}
                  onChange={(e) =>
                    setCurrentSettings({
                      ...currentSettings,
                      pressureSimulation: e.target.checked
                    })
                  }
                />
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="flex flex-col gap-3">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded border border-blue-200 dark:border-blue-900">
                <span className="font-semibold text-blue-700 dark:text-blue-300 block mb-1">
                  100% Offline & Private
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  All notes and drawings are stored exclusively on your Windows PC with atomic writes and rolling backups.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleExportBackup}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-semibold hover:bg-slate-100"
                >
                  <Download size={14} />
                  <span>Backup All to ZIP</span>
                </button>

                <label className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-semibold hover:bg-slate-100 cursor-pointer">
                  <Upload size={14} />
                  <span>Restore from ZIP</span>
                  <input
                    type="file"
                    accept=".zip"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <button
            onClick={() => setSettingsOpen(false)}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}
