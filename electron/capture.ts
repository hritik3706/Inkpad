import { BrowserWindow, desktopCapturer, screen } from 'electron'

export async function captureFullScreen(): Promise<string> {
  const primaryDisplay = screen.getPrimaryDisplay()
  const { width, height } = primaryDisplay.size

  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: {
      width: width * primaryDisplay.scaleFactor,
      height: height * primaryDisplay.scaleFactor
    }
  })

  if (sources.length > 0) {
    return sources[0].thumbnail.toDataURL()
  }

  throw new Error('No screen source available for snip')
}

export async function openSnipOverlay(mainWindow: BrowserWindow): Promise<string | null> {
  mainWindow.hide()

  // Small delay to ensure main window is hidden
  await new Promise(resolve => setTimeout(resolve, 200))

  try {
    const fullScreenDataUrl = await captureFullScreen()
    mainWindow.show()
    return fullScreenDataUrl
  } catch (err) {
    mainWindow.show()
    throw err
  }
}
