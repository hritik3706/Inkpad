import { PageObject } from '../model/types'

let internalObjectClipboard: PageObject[] | null = null

export async function copyObjectsToClipboard(objects: PageObject[], canvasSnapshot?: HTMLCanvasElement): Promise<void> {
  internalObjectClipboard = JSON.parse(JSON.stringify(objects))

  // If electron is available and we have a rendered canvas snippet, put PNG on Windows clipboard!
  if (canvasSnapshot && typeof window !== 'undefined' && window.inkpad) {
    try {
      const dataUrl = canvasSnapshot.toDataURL('image/png')
      await window.inkpad.clipboard.writeImage(dataUrl)
    } catch (e) {
      console.error('Failed to write image to system clipboard', e)
    }
  }
}

export function getInternalClipboardObjects(): PageObject[] | null {
  if (!internalObjectClipboard) return null
  return JSON.parse(JSON.stringify(internalObjectClipboard))
}

export async function readClipboardImage(): Promise<string | null> {
  if (typeof window !== 'undefined' && window.inkpad) {
    try {
      return await window.inkpad.clipboard.readImage()
    } catch (e) {
      console.error('Failed to read image from system clipboard', e)
    }
  }

  // Web fallback: navigator.clipboard
  try {
    const items = await navigator.clipboard.read()
    for (const item of items) {
      for (const type of item.types) {
        if (type.startsWith('image/')) {
          const blob = await item.getType(type)
          return new Promise<string>((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.readAsDataURL(blob)
          })
        }
      }
    }
  } catch {}

  return null
}
