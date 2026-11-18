import { getStroke } from 'perfect-freehand'
import { Background, BrushType, PageObject, Shape, Stamp, Stroke } from '../model/types'

export function renderBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bg: Background,
  invertDark: boolean = false
) {
  ctx.save()

  // Base background fill
  if (bg.type === 'blank') {
    ctx.fillStyle = invertDark ? '#050814' : bg.color || '#ffffff'
    ctx.fillRect(0, 0, width, height)
  } else if (bg.type === 'lined') {
    const isDark = invertDark || bg.color.startsWith('#0')
    ctx.fillStyle = isDark ? '#050814' : bg.color || '#ffffff'
    ctx.fillRect(0, 0, width, height)

    // Red left margin line (classic notebook)
    const marginX = Math.round(width * 0.12)
    ctx.strokeStyle = isDark ? '#ef4444' : '#f87171'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(marginX, 0)
    ctx.lineTo(marginX, height)
    ctx.stroke()

    // Ruled lines
    ctx.strokeStyle = isDark ? '#1e293b' : '#e2e8f0'
    ctx.lineWidth = 1
    const spacing = bg.spacing || 32
    for (let y = spacing; y < height; y += spacing) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  } else if (bg.type === 'grid') {
    const isDark = invertDark || bg.color.startsWith('#0')
    ctx.fillStyle = isDark ? '#050814' : bg.color || '#ffffff'
    ctx.fillRect(0, 0, width, height)

    ctx.strokeStyle = isDark ? '#1e293b' : '#f1f5f9'
    ctx.lineWidth = 1
    const spacing = bg.spacing || 24

    ctx.beginPath()
    for (let x = spacing; x < width; x += spacing) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
    }
    for (let y = spacing; y < height; y += spacing) {
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
    }
    ctx.stroke()
  } else if (bg.type === 'dotted') {
    // Dark Dotted Background (OLED Black + Luminous Dots)
    const isDark = invertDark || (bg.color && (bg.color.startsWith('#0') || bg.color.startsWith('#1')))
    const bgColor = isDark ? (bg.color || '#050814') : (bg.color || '#ffffff')
    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, width, height)

    const defaultDotColor = isDark ? '#38bdf8' : '#94a3b8'
    ctx.fillStyle = (bg as any).dotColor || defaultDotColor
    const spacing = bg.spacing || 24
    const dotRadius = (bg as any).dotRadius || (isDark ? 1.3 : 1.2)

    for (let x = spacing; x < width; x += spacing) {
      for (let y = spacing; y < height; y += spacing) {
        ctx.beginPath()
        ctx.arc(x, y, dotRadius, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else if (bg.type === 'cornell') {
    // Cornell Notes Template
    const isDark = invertDark || bg.color.startsWith('#0')
    ctx.fillStyle = isDark ? '#050814' : '#ffffff'
    ctx.fillRect(0, 0, width, height)

    // Cue Column divider at 28%
    const cueX = Math.round(width * 0.28)
    const summaryY = Math.round(height * 0.8)

    ctx.strokeStyle = isDark ? '#38bdf8' : '#3b82f6'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(cueX, 0)
    ctx.lineTo(cueX, summaryY)
    ctx.stroke()

    // Summary divider at 80% height
    ctx.beginPath()
    ctx.moveTo(0, summaryY)
    ctx.lineTo(width, summaryY)
    ctx.stroke()

    // Ruled lines in note area
    ctx.strokeStyle = isDark ? '#1e293b' : '#f1f5f9'
    ctx.lineWidth = 1
    const spacing = 28
    for (let y = spacing; y < summaryY; y += spacing) {
      ctx.beginPath()
      ctx.moveTo(cueX, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }

  ctx.restore()
}

/**
 * Renders stroke with 8 distinct brush textures & dynamics
 */
export function renderStroke(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  if (stroke.points.length === 0) return

  ctx.save()
  if (stroke.transform) {
    ctx.translate(stroke.transform.x || 0, stroke.transform.y || 0)
  }

  ctx.globalAlpha = stroke.opacity ?? 1
  if (stroke.blend === 'multiply' || stroke.tool === 'highlighter') {
    ctx.globalCompositeOperation = 'multiply'
  }

  const inputPoints = stroke.points.map(pt => [pt.x, pt.y, pt.p ?? 0.5])
  const tool = stroke.tool

  // Brush dynamics tuning
  let size = stroke.width
  let thinning = 0.1
  let smoothing = Math.max(0.2, stroke.smoothing / 100)
  let streamline = 0.5

  if (tool === 'fountain') {
    thinning = 0.75
    streamline = 0.55
  } else if (tool === 'brush-pen') {
    thinning = 0.85
    streamline = 0.6
  } else if (tool === 'fine-liner') {
    thinning = 0
    streamline = 0.35
  } else if (tool === 'pencil') {
    thinning = 0.3
    streamline = 0.4
    // Subtle graphite grain simulation
    ctx.shadowColor = stroke.color
    ctx.shadowBlur = 0.5
  } else if (tool === 'marker') {
    thinning = 0.05
    ctx.globalAlpha = (stroke.opacity ?? 1) * 0.85
  } else if (tool === 'highlighter') {
    thinning = 0
    ctx.globalAlpha = (stroke.opacity ?? 0.45)
  } else if (tool === 'chalk') {
    thinning = 0.2
    // Chalk texture
    ctx.setLineDash([2, 1])
  }

  const outline = getStroke(inputPoints, {
    size,
    thinning,
    smoothing,
    streamline,
    easing: t => t,
    simulatePressure: true
  })

  if (outline.length > 0) {
    ctx.fillStyle = stroke.color
    ctx.beginPath()
    ctx.moveTo(outline[0][0], outline[0][1])
    for (let i = 1; i < outline.length; i++) {
      ctx.lineTo(outline[i][0], outline[i][1])
    }
    ctx.closePath()
    ctx.fill()
  }

  ctx.restore()
}

export function renderShape(ctx: CanvasRenderingContext2D, shape: Shape) {
  ctx.save()
  if (shape.transform) {
    ctx.translate(shape.transform.x || 0, shape.transform.y || 0)
  }

  ctx.globalAlpha = shape.opacity ?? 1
  ctx.strokeStyle = shape.strokeColor
  ctx.lineWidth = shape.strokeWidth
  if (shape.dashStyle === 'dashed') {
    ctx.setLineDash([8, 6])
  } else if (shape.dashStyle === 'dotted') {
    ctx.setLineDash([3, 4])
  } else {
    ctx.setLineDash([])
  }

  const { x, y, width, height } = shape
  const cx = x + width / 2
  const cy = y + height / 2

  ctx.beginPath()
  switch (shape.shapeType) {
    case 'line':
      ctx.moveTo(x, y)
      ctx.lineTo(x + width, y + height)
      ctx.stroke()
      break

    case 'arrow': {
      ctx.moveTo(x, y)
      const toX = x + width
      const toY = y + height
      ctx.lineTo(toX, toY)
      ctx.stroke()

      const angle = Math.atan2(toY - y, toX - x)
      const headLen = Math.min(25, Math.max(12, shape.strokeWidth * 3.5))
      ctx.beginPath()
      ctx.fillStyle = shape.strokeColor
      ctx.moveTo(toX, toY)
      ctx.lineTo(toX - headLen * Math.cos(angle - Math.PI / 6), toY - headLen * Math.sin(angle - Math.PI / 6))
      ctx.lineTo(toX - headLen * Math.cos(angle + Math.PI / 6), toY - headLen * Math.sin(angle + Math.PI / 6))
      ctx.closePath()
      ctx.fill()
      break
    }

    case 'double-arrow': {
      const toX = x + width
      const toY = y + height
      ctx.moveTo(x, y)
      ctx.lineTo(toX, toY)
      ctx.stroke()

      const angle = Math.atan2(toY - y, toX - x)
      const headLen = Math.min(25, Math.max(12, shape.strokeWidth * 3.5))

      // Head at end
      ctx.beginPath()
      ctx.fillStyle = shape.strokeColor
      ctx.moveTo(toX, toY)
      ctx.lineTo(toX - headLen * Math.cos(angle - Math.PI / 6), toY - headLen * Math.sin(angle - Math.PI / 6))
      ctx.lineTo(toX - headLen * Math.cos(angle + Math.PI / 6), toY - headLen * Math.sin(angle + Math.PI / 6))
      ctx.closePath()
      ctx.fill()

      // Head at start
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + headLen * Math.cos(angle - Math.PI / 6), y + headLen * Math.sin(angle - Math.PI / 6))
      ctx.lineTo(x + headLen * Math.cos(angle + Math.PI / 6), y + headLen * Math.sin(angle + Math.PI / 6))
      ctx.closePath()
      ctx.fill()
      break
    }

    case 'rect':
    case 'square':
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fillRect(x, y, width, height)
        ctx.restore()
      }
      ctx.strokeRect(x, y, width, height)
      break

    case 'roundedRect': {
      const radius = Math.min(16, Math.abs(width) / 4, Math.abs(height) / 4)
      ctx.roundRect(x, y, width, height, radius)
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fill()
        ctx.restore()
      }
      ctx.stroke()
      break
    }

    case 'ellipse':
    case 'circle': {
      const rx = Math.abs(width / 2)
      const ry = Math.abs(height / 2)
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fill()
        ctx.restore()
      }
      ctx.stroke()
      break
    }

    case 'triangle':
      ctx.moveTo(cx, y)
      ctx.lineTo(x + width, y + height)
      ctx.lineTo(x, y + height)
      ctx.closePath()
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fill()
        ctx.restore()
      }
      ctx.stroke()
      break

    case 'diamond':
      ctx.moveTo(cx, y)
      ctx.lineTo(x + width, cy)
      ctx.lineTo(cx, y + height)
      ctx.lineTo(x, cy)
      ctx.closePath()
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fill()
        ctx.restore()
      }
      ctx.stroke()
      break

    case 'star': {
      const spikes = 5
      const outerRadius = Math.min(Math.abs(width), Math.abs(height)) / 2
      const innerRadius = outerRadius * 0.45
      let rot = (Math.PI / 2) * 3
      const step = Math.PI / spikes

      ctx.moveTo(cx, cy - outerRadius)
      for (let i = 0; i < spikes; i++) {
        ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius)
        rot += step
        ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius)
        rot += step
      }
      ctx.closePath()
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fill()
        ctx.restore()
      }
      ctx.stroke()
      break
    }

    case 'heart': {
      const topY = y + height * 0.3
      ctx.moveTo(cx, y + height)
      ctx.bezierCurveTo(x, y + height * 0.6, x, y, cx, topY)
      ctx.bezierCurveTo(x + width, y, x + width, y + height * 0.6, cx, y + height)
      ctx.closePath()
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fill()
        ctx.restore()
      }
      ctx.stroke()
      break
    }

    case 'cloud': {
      // Fluffy cloud circles
      const r = Math.min(width, height) / 4
      ctx.arc(x + r * 1.5, y + r * 1.5, r, Math.PI * 0.75, Math.PI * 1.75)
      ctx.arc(cx, y + r, r * 1.2, Math.PI * 1.1, Math.PI * 1.9)
      ctx.arc(x + width - r * 1.5, y + r * 1.5, r, Math.PI * 1.25, Math.PI * 0.25)
      ctx.arc(x + width - r, y + height - r, r, 0, Math.PI * 0.5)
      ctx.arc(x + r, y + height - r, r, Math.PI * 0.5, Math.PI)
      ctx.closePath()
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fill()
        ctx.restore()
      }
      ctx.stroke()
      break
    }

    case 'speech-bubble': {
      const radius = 12
      const tailHeight = 15
      ctx.roundRect(x, y, width, height - tailHeight, radius)
      ctx.moveTo(x + 20, y + height - tailHeight)
      ctx.lineTo(x + 10, y + height)
      ctx.lineTo(x + 35, y + height - tailHeight)
      if (shape.fillColor) {
        ctx.fillStyle = shape.fillColor
        ctx.save()
        ctx.globalAlpha = (shape.opacity ?? 1) * (shape.fillOpacity ?? 1)
        ctx.fill()
        ctx.restore()
      }
      ctx.stroke()
      break
    }

    case 'redaction':
      ctx.fillStyle = '#000000'
      ctx.fillRect(x, y, width, height)
      break
  }

  // Double click text inside shape
  if (shape.text) {
    ctx.save()
    ctx.font = `bold ${shape.fontSize || 14}px ${shape.fontFamily || 'Inter, sans-serif'}`
    ctx.fillStyle = shape.textColor || shape.strokeColor
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(shape.text, cx, cy, width - 12)
    ctx.restore()
  }

  ctx.restore()
}

export function renderStamp(ctx: CanvasRenderingContext2D, stamp: Stamp) {
  ctx.save()
  if (stamp.transform) {
    ctx.translate(stamp.transform.x || 0, stamp.transform.y || 0)
  }

  const { x, y, size, color, stampType } = stamp
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, size / 8)

  ctx.beginPath()
  switch (stampType) {
    case 'check':
      ctx.moveTo(x - size * 0.35, y)
      ctx.lineTo(x - size * 0.1, y + size * 0.3)
      ctx.lineTo(x + size * 0.4, y - size * 0.3)
      ctx.stroke()
      break

    case 'cross':
      ctx.moveTo(x - size * 0.3, y - size * 0.3)
      ctx.lineTo(x + size * 0.3, y + size * 0.3)
      ctx.moveTo(x + size * 0.3, y - size * 0.3)
      ctx.lineTo(x - size * 0.3, y + size * 0.3)
      ctx.stroke()
      break

    case 'star': {
      const spikes = 5
      const outerRadius = size / 2
      const innerRadius = size / 4
      let rot = (Math.PI / 2) * 3
      const step = Math.PI / spikes

      ctx.moveTo(x, y - outerRadius)
      for (let i = 0; i < spikes; i++) {
        ctx.lineTo(x + Math.cos(rot) * outerRadius, y + Math.sin(rot) * outerRadius)
        rot += step
        ctx.lineTo(x + Math.cos(rot) * innerRadius, y + Math.sin(rot) * innerRadius)
        rot += step
      }
      ctx.closePath()
      ctx.fill()
      break
    }

    case 'question':
      ctx.font = `bold ${Math.round(size)}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('?', x, y)
      break

    case 'exclamation':
      ctx.font = `bold ${Math.round(size)}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('!', x, y)
      break

    case 'comment':
      ctx.roundRect(x - size / 2, y - size * 0.4, size, size * 0.65, 4)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x - size * 0.2, y + size * 0.25)
      ctx.lineTo(x - size * 0.35, y + size * 0.45)
      ctx.lineTo(x, y + size * 0.25)
      ctx.closePath()
      ctx.fill()
      break

    default:
      if (stamp.customText) {
        ctx.font = `bold ${Math.round(size * 0.6)}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(stamp.customText, x, y)
      }
  }

  ctx.restore()
}

export function renderPageObject(ctx: CanvasRenderingContext2D, obj: PageObject) {
  switch (obj.kind) {
    case 'stroke':
      renderStroke(ctx, obj)
      break
    case 'shape':
      renderShape(ctx, obj)
      break
    case 'stamp':
      renderStamp(ctx, obj)
      break
    case 'textbox': {
      ctx.save()
      if (obj.transform) ctx.translate(obj.transform.x || 0, obj.transform.y || 0)
      if (obj.backgroundColor) {
        ctx.fillStyle = obj.backgroundColor
        ctx.fillRect(obj.x, obj.y, obj.width, obj.height)
      }
      ctx.font = `${obj.fontSize || 16}px ${obj.fontFamily || 'Inter, sans-serif'}`
      ctx.fillStyle = obj.color || '#000000'
      ctx.textBaseline = 'top'

      const lines = obj.text.split('\n')
      let currY = obj.y + 4
      for (const line of lines) {
        ctx.fillText(line, obj.x + 4, currY, obj.width - 8)
        currY += (obj.fontSize || 16) * 1.3
      }
      ctx.restore()
      break
    }
    case 'sticky': {
      ctx.save()
      if (obj.transform) ctx.translate(obj.transform.x || 0, obj.transform.y || 0)
      ctx.fillStyle = 'rgba(0,0,0,0.1)'
      ctx.fillRect(obj.x + 3, obj.y + 3, obj.width, obj.height)

      ctx.fillStyle = obj.color || '#fef08a'
      ctx.fillRect(obj.x, obj.y, obj.width, obj.height)

      ctx.fillStyle = 'rgba(0,0,0,0.05)'
      ctx.fillRect(obj.x, obj.y, obj.width, 18)

      ctx.font = '14px sans-serif'
      ctx.fillStyle = '#1e293b'
      ctx.textBaseline = 'top'
      const lines = obj.text.split('\n')
      let currY = obj.y + 24
      for (const line of lines) {
        ctx.fillText(line, obj.x + 8, currY, obj.width - 16)
        currY += 18
      }
      ctx.restore()
      break
    }
    case 'image': {
      if (obj.src) {
        ctx.save()
        if (obj.transform) ctx.translate(obj.transform.x || 0, obj.transform.y || 0)
        ctx.globalAlpha = obj.opacity ?? 1
        const img = new Image()
        img.src = obj.src
        if (img.complete) {
          ctx.drawImage(img, obj.x, obj.y, obj.width, obj.height)
        }
        ctx.restore()
      }
      break
    }
  }
}
