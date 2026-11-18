# InkPad UX Strategy (Phase 2)

## 1. Core Principles

1. **Canvas First (Content is King):**  
   The canvas or document note is the absolute focus. The UI chrome must be quiet, elegant, non-intrusive, and fade into the background while writing or sketching.
2. **Progressive Disclosure (Simple by default, powerful on demand):**  
   At rest, only the primary controls needed for 90% of work are visible. Deep tools (specialized shapes, presentation mode, replay) are exactly 1 click away via cohesive popovers and menus.
3. **Ergonomic & Trackpad-First:**  
   Click-Lock drawing (`L`), 0.75s dwell-to-snap shape detection, and smooth inertial panning (`H` / `Space`) make drawing fluid and effortless without requiring a stylus or external mouse.
4. **Forgiving & Undo-Driven:**  
   Every destructive action is immediately reversible via `Ctrl+Z` or the Trash bin. No nagging confirmation modals for routine tasks.
5. **Predictable & Accessible:**  
   Native Windows shortcuts, 32px minimum hit targets, WCAG 2.2 AA contrast in both light and dark themes, and full keyboard navigation.

---

## 2. Control Budget & Information Architecture

### Main Screen Control Budget (Target: <= 7 Primary Control Groups at Rest)

| Control Group | Controls Visible at Rest | Progressive Disclosure Mechanism |
|---|---|---|
| **1. Primary Mode** | Segmented pill: `[Type]` `[Draw]` `[Select]` `[Pan]` | 1-click mode switch (Shortcuts: `T`, `D`, `V`, `H`). |
| **2. Active Tool & Picker** | Single active tool button (e.g. `Pen` with chevron `▼`) | Clicking opens the **Tool Drawer Popover**: Brushes (Ballpoint, Fountain, Pencil, Highlighter), Erasers (Stroke, Split), Shapes (9 geometric shapes), Annotations (Text Box, Sticky Note, Copy Region). |
| **3. Trackpad Ergonomics** | Compact group: `Click-Lock (L)` badge + `Smooth` slider + `Shape Snap (0.75s)` sparkle | 1-click toggle for hands-free drawing and shape snapping. |
| **4. Quick Styling** | Active color swatch + 5 quick dots + size slider | Clicking the palette opens the full 12-color grid. Size slider has direct numeric feedback. |
| **5. History** | `Undo (Ctrl+Z)` and `Redo (Ctrl+Y)` | Disabled state when stack is empty. |
| **6. More Tools (`...`)** | Single `More` popover button | Holds secondary utilities: Screen Annotate (`Ctrl+Shift+A`), Ink Replay, Presentation Mode, Precision Zoom Window (`Z`), and Quick Export. |

---

## 3. Top 5 Tasks Optimization

1. **Take a Quick Note:**  
   Click `Type` or press `T` -> Start typing immediately. Expressions like `15*4=` auto-calculate inline without prompt dialogs.
2. **Freehand Sketch:**  
   Click `Draw` or press `D` -> Draw fluidly with velocity-sensitive pressure and stabilization.
3. **Draw Accurate Diagrams & Shapes:**  
   Draw any shape (rectangle, triangle, circle, star, line) and **hold cursor stationary for 0.75s** -> snaps into a perfect vector geometry with alternative shapes offered via `SmartActionBar`.
4. **Annotate PDF / Images:**  
   Drag and drop any PDF or image onto the canvas, or press `Ctrl+Shift+S` to snip any area of the desktop directly into the note.
5. **Export / Share:**  
   Accessible via TitleBar Quick Export icon, Toolbar `More` menu, RightPanel, or `Ctrl+K`.

---

## 4. Standardized Terminology (`COPY_GUIDE.md`)

- **Draw**: Freehand ink, pencil, and highlighter.
- **Type**: Rich-text and handwritten text generation.
- **Select**: Select, transform, move, rotate, and delete objects.
- **Pan**: Move the canvas viewport.
- **Click-Lock**: Hands-free trackpad drawing (click to start, move, click to end).
- **Shape Snapping**: Hold still for 0.75s to convert freehand strokes into perfect geometric shapes.
- **Stabilization**: Stroke smoothing percentage.
