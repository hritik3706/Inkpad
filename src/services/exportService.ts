import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'
import { Note, Page, PageObject } from '../model/types'
import { storageService } from './storage'

export async function exportPageToPNG(
  canvas: HTMLCanvasElement,
  scale: number = 2,
  transparent: boolean = false
): Promise<string> {
  const offscreen = document.createElement('canvas')
  offscreen.width = canvas.width * scale
  offscreen.height = canvas.height * scale
  const ctx = offscreen.getContext('2d')!

  if (!transparent) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, offscreen.width, offscreen.height)
  }

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, 0, 0, offscreen.width, offscreen.height)
  return offscreen.toDataURL('image/png')
}

export function extractTextFromNote(note: Note): { plainText: string; markdown: string } {
  let plain = `# ${note.title}\n\n`
  let md = `# ${note.title}\n\n`

  for (let i = 0; i < note.pages.length; i++) {
    const page = note.pages[i]
    if (note.pages.length > 1) {
      plain += `\n--- Page ${i + 1} ---\n\n`
      md += `\n---\n## Page ${i + 1}\n\n`
    }

    // Text doc from Tiptap if present
    if (page.textDoc && page.textDoc.content) {
      const textFromContent = parseTiptapContent(page.textDoc.content)
      plain += textFromContent.plain + '\n'
      md += textFromContent.markdown + '\n'
    }

    // Text from textboxes & sticky notes
    const textObjects = page.objects.filter(o => o.kind === 'textbox' || o.kind === 'sticky')
    if (textObjects.length > 0) {
      plain += '\n[Notes & Annotations]\n'
      md += '\n### Notes & Annotations\n'
      for (const obj of textObjects) {
        if (obj.kind === 'textbox' || obj.kind === 'sticky') {
          plain += `- ${obj.text}\n`
          md += `- ${obj.text}\n`
        }
      }
    }
  }

  return { plainText: plain, markdown: md }
}

function parseTiptapContent(content: any[]): { plain: string; markdown: string } {
  let plain = ''
  let md = ''

  for (const node of content) {
    if (node.type === 'paragraph') {
      const text = (node.content || []).map((c: any) => c.text || '').join('')
      plain += text + '\n'
      md += text + '\n\n'
    } else if (node.type === 'heading') {
      const level = node.attrs?.level || 1
      const text = (node.content || []).map((c: any) => c.text || '').join('')
      const hashes = '#'.repeat(level)
      plain += text + '\n'
      md += `${hashes} ${text}\n\n`
    } else if (node.type === 'bulletList') {
      for (const item of node.content || []) {
        const itemText = (item.content || [])
          .map((p: any) => (p.content || []).map((c: any) => c.text || '').join(''))
          .join(' ')
        plain += `* ${itemText}\n`
        md += `* ${itemText}\n`
      }
      md += '\n'
    } else if (node.type === 'orderedList') {
      let idx = 1
      for (const item of node.content || []) {
        const itemText = (item.content || [])
          .map((p: any) => (p.content || []).map((c: any) => c.text || '').join(''))
          .join(' ')
        plain += `${idx}. ${itemText}\n`
        md += `${idx}. ${itemText}\n`
        idx++
      }
      md += '\n'
    } else if (node.type === 'taskList') {
      for (const item of node.content || []) {
        const checked = item.attrs?.checked ? 'x' : ' '
        const itemText = (item.content || [])
          .map((p: any) => (p.content || []).map((c: any) => c.text || '').join(''))
          .join(' ')
        plain += `[${checked}] ${itemText}\n`
        md += `- [${checked}] ${itemText}\n`
      }
      md += '\n'
    } else if (node.type === 'codeBlock') {
      const text = (node.content || []).map((c: any) => c.text || '').join('')
      plain += text + '\n'
      md += `\`\`\`\n${text}\n\`\`\`\n\n`
    } else if (node.type === 'blockquote') {
      const text = (node.content || [])
        .map((p: any) => (p.content || []).map((c: any) => c.text || '').join(''))
        .join('\n')
      plain += `> ${text}\n`
      md += `> ${text}\n\n`
    }
  }

  return { plain, md }
}

export async function createFullBackupZip(): Promise<Uint8Array> {
  const zip = new JSZip()
  const notesMeta = await storageService.listNotes()
  const notesFolder = zip.folder('notes')

  for (const meta of notesMeta) {
    const fullNote = await storageService.loadNote(meta.id)
    if (fullNote && notesFolder) {
      notesFolder.file(`${fullNote.id}.json`, JSON.stringify(fullNote, null, 2))
    }
  }

  const notebooks = storageService.getNotebooks()
  zip.file('notebooks.json', JSON.stringify(notebooks, null, 2))

  const settings = await storageService.loadSettings()
  zip.file('settings.json', JSON.stringify(settings, null, 2))

  return await zip.generateAsync({ type: 'uint8array' })
}

export async function restoreBackupZip(zipBuffer: ArrayBuffer): Promise<number> {
  const zip = await JSZip.loadAsync(zipBuffer)
  let importedCount = 0

  const notesFolder = zip.folder('notes')
  if (notesFolder) {
    const files = Object.keys(zip.files).filter(name => name.startsWith('notes/') && name.endsWith('.json'))
    for (const filename of files) {
      const content = await zip.files[filename].async('string')
      try {
        const note = JSON.parse(content)
        await storageService.saveNote(note)
        importedCount++
      } catch (e) {
        console.error('Error importing note from zip', filename, e)
      }
    }
  }

  return importedCount
}

/**
 * Creates flattened annotated PDF using pdf-lib and page canvas rendering
 */
export async function exportAnnotatedPDF(
  pageCanvases: HTMLCanvasElement[]
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()

  for (const canvas of pageCanvases) {
    const pngDataUrl = canvas.toDataURL('image/png')
    const pngImageBytes = await fetch(pngDataUrl).then(res => res.arrayBuffer())
    const pngImage = await pdfDoc.embedPng(pngImageBytes)

    const page = pdfDoc.addPage([canvas.width, canvas.height])
    page.drawImage(pngImage, {
      x: 0,
      y: 0,
      width: canvas.width,
      height: canvas.height
    })
  }

  return await pdfDoc.save()
}
