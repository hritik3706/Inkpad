# InkPad 🖊️

**A Windows notepad, drawing pad, and annotation tool designed specifically for trackpad input.**

InkPad combines rich-text note taking, freehand drawing, and document annotation into a single, blazing-fast, 100% offline desktop application.
it is a one stop solution for your daily work and annotation problems 
---

## 🌟 Key Features

### 1. Trackpad-First Ergonomics
- **Click-Lock Drawing (Press `L`):** Tap or click once to start drawing, glide your finger freely without holding down the button or physical trackpad click, and tap again or press Enter to finish. Esc cancels.
- **Stroke Stabilization (0–100%):** Moving average smoothing, Catmull-Rom/Chaikin curve refinement, and a **Lazy-Brush (virtual rope)** that absorbs micro-jitters from trackpad friction.
- **Shape Snapping ("Hold to Perfect"):** Pause for ~600 ms at the end of drawing a line, circle, ellipse, rectangle, or triangle to snap it into a clean vector shape. Undo (`Ctrl+Z`) restores the freehand stroke.
- **Simulated Velocity Pressure:** Slower finger movements render thicker fountain-pen strokes; faster movements taper off gracefully.
- **Keyboard-Assisted Drawing:**
  - `Shift`: Constrain lines to 0°, 45°, 90°; constrain shapes to squares and circles.
  - `Alt`: Draw shapes centered at the start point.
  - `Ctrl`: Temporary eraser.
  - `Space`: Temporary pan.
  - `[` and `]`: Quick brush size adjustment.
  - `1` through `9`: Instantly switch pen presets.

### 2. Rich Text Notepad
- **Document & Canvas Modes:** Seamlessly switch between a traditional flowing rich-text document or an infinite canvas with placeable sticky notes and textboxes.
- **Tiptap Rich-Text Engine:** Headings (H1–H3), bold, italic, underline, strikethrough, checklists (`[]`), bullet & numbered lists, tables, code blocks, and block quotes.
- **Markdown Shortcuts:** Type `#`, `-`, or `1.` directly to format on the fly.
- **Organization:** Notebooks, color-coded tags, pinned notes, reorderable tabs, and a trash bin with restore/permanent delete.

### 3. Annotation & Screen Snip
- **PDF & Image Markup:** Drop any PDF or image (PNG, JPG, WEBP, BMP) onto InkPad. Annotate without modifying the original file.
- **Screen Snip (`Ctrl+Shift+S`):** Global hotkey captures your screen and opens an instant rectangle snip tool. The snippet lands on your current note page ready for markup.
- **Copy Region (`Ctrl+Shift+C`):** Select any area of your page and copy it directly to the Windows clipboard as a high-resolution PNG to paste into Slack, Teams, Word, or email.
- **Redaction Tool:** Mark sensitive text or areas with blackout rectangles.

### 4. Storage & Reliability
- **100% Offline & Private:** Zero network requests, zero telemetry.
- **Atomic File Writes:** Prevents file corruption during unexpected power loss.
- **Rolling Backups:** Automatically keeps the last 10 versions of every note.
- **Crash Recovery & Quarantine:** Detects unclean shutdowns and safely quarantines damaged files.

---

## 🚀 Getting Started

### Prerequisites
- Windows 10 or Windows 11 (64-bit)
- Node.js 18+ (tested on Node v22)
- npm 9+

### Installation & Development
```powershell
# Clone or open the repository
cd c:\notman

# Install dependencies
npm install

# Run Vitest test suite
npm test

# Run local development server with hot-reload
npm run dev

# Build production bundles
npm run build

# Package unpacked Windows application
npm run pack

# Package NSIS installer and portable executable
npm run dist
```

The packaged executable will be available at:
- `dist/win-unpacked/InkPad.exe`
- `dist/InkPad Setup 1.0.0.exe` (NSIS Installer)
- `dist/InkPad 1.0.0.exe` (Portable executable)

---

## ⌨️ Keyboard & Trackpad Shortcuts

| Action | Shortcut |
|---|---|
| **New Note** | `Ctrl + N` |
| **New Tab / Close Tab** | `Ctrl + T` / `Ctrl + W` |
| **Search / Quick Switcher** | `Ctrl + F` / `Ctrl + P` |
| **Save Now** | `Ctrl + S` |
| **Undo / Redo** | `Ctrl + Z` / `Ctrl + Y` (or `Ctrl + Shift + Z`) |
| **Type / Draw / Select / Pan Mode** | `T` / `D` / `V` / `H` |
| **Ballpoint Pen / Highlighter / Eraser** | `P` / `M` / `E` |
| **Rectangle / Ellipse / Arrow / Line** | `R` / `O` / `A` / `I` |
| **Toggle Click-Lock Mode** | `L` |
| **Brush Size Down / Up** | `[` / `]` |
| **Pen Presets 1–9** | `1` to `9` |
| **Constrain Line / Square** | Hold `Shift` |
| **Temporary Eraser** | Hold `Ctrl` |
| **Temporary Pan** | Hold `Space` + Drag |
| **Zoom In / Out** | `Ctrl + Plus` / `Ctrl + Minus` (or Touchpad Pinch) |
| **Fit Page / 100% Zoom** | `Ctrl + 0` / `Ctrl + 1` |
| **Screen Snip** | `Ctrl + Shift + S` |
| **Copy Region to Clipboard** | `Ctrl + Shift + C` |
| **Toggle Sidebar** | `Ctrl + B` |
| **Shortcuts Cheat Sheet** | `Ctrl + /` |

---

## 🛠️ Windows Precision Touchpad Tips

### Windows "Tap to Drag"
If you prefer dragging without clicking down the trackpad:
1. Open **Windows Settings** -> **Bluetooth & devices** -> **Touchpad**.
2. Under **Taps**, check **"Tap twice and drag to multi-select"**.
3. Now you can double-tap and hold to draw in standard Draw mode, or use InkPad's built-in **Click-Lock Mode (`L`)** for zero-pressure continuous sketching.

### Avoiding Gesture Conflicts
Windows assigns 3-finger and 4-finger gestures to virtual desktops and app switching. InkPad maps:
- **Two-finger drag:** Pan canvas
- **Pinch-to-zoom:** Smooth zoom anchored to cursor
- **Three-finger tap/swipe:** Configurable in Settings -> Trackpad

---

## 🔒 Code Signing
Code-signing certificates for Windows can be configured by setting `CSC_LINK` and `CSC_KEY_PASSWORD` in your environment prior to running `npm run dist`. For local development, signing is configured as optional/disabled to avoid symlink privilege requirements.

---

## 📄 License
MIT License. Built for creators and thinkers with trackpads.
