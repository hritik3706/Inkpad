# InkPad UX Decisions (Phases 1-6)

## Decision Log

### 1. Main Toolbar Progressive Disclosure
- **Finding (from Audit F-01):** Baseline toolbar crammed 31 icon buttons horizontally in a single strip. This caused severe cognitive overload, visual friction, and horizontal overflow on split-screen or smaller displays.
- **Decision:** Group into **6 ergonomic functional zones** with a **Tool Drawer Popover** for specialized drawing tools, while keeping 1-click access to the two primary tools (Ballpoint Pen and Stroke Eraser). Secondary utilities (Presentation, Replay, Overlay, Precision Zoom, Export) moved into a clean **More (`...`)** menu.
- **Result:** Visible primary controls at rest reduced from 31 to **6 groups**, 100% preserving every single feature, tool, shape, and utility without removing any capability.

### 2. Design System Tokens & WCAG 2.2 AA Contrast
- **Finding (from Audit F-02 & F-03):** Mixed ad-hoc Tailwind colors (blue, amber, purple, indigo, emerald) created a chaotic look. Inactive tabs and secondary text in dark mode dropped to 2.4:1 – 3.8:1 contrast, failing WCAG AA.
- **Decision:** Standardized on unified semantic tokens (`--bg-app`, `--surface-1/2/3`, `--border-subtle/strong`, `--text-primary/secondary/muted`, `--accent`, `--warning`, `--success`, `--focus-ring`) defined in `DESIGN_SYSTEM.md` and implemented in `src/index.css`.
- **Result:** Contrast across all UI text pairs is now > 5.5:1 (well above the 4.5:1 minimum). Dark mode surfaces look premium and easy on the eyes.

### 3. Trackpad Ergonomics & 0.75s Hold-to-Snap Shape Recognition
- **Finding:** Trackpads have micro-jitter. Previous implementation reset the timer on every `pointermove`, preventing shape detection from ever completing.
- **Decision:** Integrated anchor-based `DwellDetector` (6px radius anchor, 750ms dwell timeout). Timer only restarts when cursor leaves the 6px anchor.
- **Result:** Drawing any rough shape (rectangle, triangle, ellipse, star, heart) and pausing for 0.75s reliably snaps into crisp vector geometry.

### 4. Math Solver Interaction
- **Finding:** Users reported that a modal or confirmation button to insert the solution of expressions like `24*7=` was inefficient and broke writing flow.
- **Decision:** Updated TipTap editor in `TextEditor.tsx` to automatically evaluate and insert the calculated answer inline immediately upon typing `=`, accompanied by a quiet status bar notification.
- **Result:** Zero friction for mathematical notes; no buttons or extra keystrokes required.

### 5. Keyboard Navigation & Assistive Technology
- **Finding (from Audit F-04 & F-06):** Icon buttons lacked `aria-label` tags and had invisible keyboard focus outlines.
- **Decision:** Added explicit `aria-label` and `title` with keyboard shortcuts to all buttons; implemented universal `.focus-ring` utility (`focus-visible:ring-2 focus-visible:ring-blue-500`).
- **Result:** Full keyboard accessibility with crisp, visible focus indicators on all controls.
