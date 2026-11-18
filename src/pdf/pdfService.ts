import * as pdfjsLib from 'pdfjs-dist'

// Set worker offline
if (typeof window !== 'undefined' && !(pdfjsLib as any).GlobalWorkerOptions.workerSrc) {
  // Use worker from node_modules or disable worker for direct offline parsing
  try {
    (pdfjsLib as any).GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.js',
      import.meta.url
    ).toString()
  } catch {}
}

export interface LoadedPDF {
  numPages: number;
  getPageThumbnail: (pageIndex: number, scale?: number) => Promise<string>;
  renderPage: (pageIndex: number, canvas: HTMLCanvasElement, scale?: number) => Promise<{ width: number; height: number }>;
}

export async function loadPDFDocument(source: ArrayBuffer | Uint8Array | string): Promise<LoadedPDF> {
  const loadingTask = pdfjsLib.getDocument(
    typeof source === 'string' && source.startsWith('data:')
      ? { data: atob(source.split(',')[1]) }
      : { data: source }
  )

  const doc = await loadingTask.promise

  return {
    numPages: doc.numPages,
    getPageThumbnail: async (pageIndex: number, scale: number = 0.3): Promise<string> => {
      const page = await doc.getPage(pageIndex + 1)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      const ctx = canvas.getContext('2d')!

      await page.render({
        canvasContext: ctx,
        viewport
      }).promise

      return canvas.toDataURL('image/png')
    },
    renderPage: async (pageIndex: number, canvas: HTMLCanvasElement, scale: number = 1.5): Promise<{ width: number; height: number }> => {
      const page = await doc.getPage(pageIndex + 1)
      const viewport = page.getViewport({ scale })
      canvas.width = viewport.width
      canvas.height = viewport.height
      const ctx = canvas.getContext('2d')!

      await page.render({
        canvasContext: ctx,
        viewport
      }).promise

      return { width: viewport.width, height: viewport.height }
    }
  }
}
