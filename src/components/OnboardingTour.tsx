import React, { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { Sparkles, Sliders, Lock, Camera, Check, ArrowRight } from 'lucide-react'
import { storageService } from '../services/storage'

export const OnboardingTour: React.FC = () => {
  const { onboardingOpen, setOnboardingOpen, settings } = useAppStore()
  const [step, setStep] = useState(0)

  if (!onboardingOpen) return null

  const steps = [
    {
      title: 'Welcome to InkPad!',
      desc: 'Built specifically for laptops with trackpads. Draw smoothly, take rich notes, and mark up documents without needing a mouse or stylus.',
      icon: <Sparkles size={36} className="text-blue-500" />
    },
    {
      title: 'Stroke Stabilization',
      desc: 'Trackpad drawing can feel shaky. InkPad features adjustable stroke stabilization (0-100%) and a Lazy-Brush virtual rope that eliminates jitter.',
      icon: <Sliders size={36} className="text-purple-500" />
    },
    {
      title: 'Click-Lock Mode (Press L)',
      desc: 'Holding a trackpad button while dragging is tiring. In Click-Lock mode, tap once to start drawing, glide your finger freely, and tap again to finish!',
      icon: <Lock size={36} className="text-amber-500" />
    },
    {
      title: 'Shape Snapping & Screen Snip',
      desc: 'Pause at the end of a stroke to snap into perfect shapes. Press Ctrl+Shift+S anywhere to snip your screen and mark it up immediately.',
      icon: <Camera size={36} className="text-emerald-500" />
    }
  ]

  const handleFinish = async () => {
    setOnboardingOpen(false)
    const updated = { ...settings, onboardingCompleted: true }
    useAppStore.setState({ settings: updated })
    await storageService.saveSettings(updated)
  }

  const current = steps[step]

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-6 text-center items-center">
        <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-full mb-4">
          {current.icon}
        </div>

        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">
          {current.title}
        </h3>

        <p className="text-xs text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
          {current.desc}
        </p>

        {/* Step dots */}
        <div className="flex gap-1.5 mb-6">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={`w-2 h-2 rounded-full transition-all ${
                step === idx ? 'w-6 bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Buttons */}
        <div className="flex gap-3 w-full">
          <button
            onClick={handleFinish}
            className="flex-1 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700"
          >
            Skip
          </button>

          {step < steps.length - 1 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1 shadow-xs"
            >
              <span>Next</span>
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              onClick={handleFinish}
              className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1 shadow-xs"
            >
              <Check size={14} />
              <span>Get Started</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
