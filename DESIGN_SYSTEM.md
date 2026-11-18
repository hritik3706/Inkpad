# InkPad Design System (Phase 3)

## 1. Design Tokens

### 1.1 Color Tokens (Semantic & WCAG 2.2 AA Compliant)

| Token Name | Light Theme Value | Dark Theme Value | Usage |
|---|---|---|---|
| `--bg-app` | `#f8fafc` (slate-50) | `#090d16` (slate-950) | Root application backdrop |
| `--surface-1` | `#ffffff` (white) | `#0f172a` (slate-900) | Main toolbar, title bar, sidebar |
| `--surface-2` | `#f1f5f9` (slate-100) | `#1e293b` (slate-800) | Active buttons, chips, tab strip background |
| `--surface-3` | `#e2e8f0` (slate-200) | `#334155` (slate-700) | Hovered surfaces, dropdown popovers |
| `--border-subtle` | `#e2e8f0` (slate-200) | `#1e293b` (slate-800) | Subtle dividers, panel borders |
| `--border-strong` | `#cbd5e1` (slate-300) | `#334155` (slate-700) | Control outlines, inputs, active borders |
| `--text-primary` | `#0f172a` (slate-900) | `#f8fafc` (slate-50) | Primary headings, active tool names (Contrast > 14:1) |
| `--text-secondary` | `#475569` (slate-600) | `#cbd5e1` (slate-300) | Secondary labels, descriptions (Contrast > 5.5:1) |
| `--text-muted` | `#64748b` (slate-500) | `#94a3b8` (slate-400) | Keyboard shortcuts, tooltips, hints (Contrast > 4.5:1) |
| `--accent` | `#2563eb` (blue-600) | `#38bdf8` (sky-400) | Active states, primary action highlights |
| `--accent-surface` | `#eff6ff` (blue-50) | `#0c4a6e` (sky-950/40) | Active pill background |
| `--warning` | `#d97706` (amber-600) | `#fbbf24` (amber-400) | Click-Lock indicator, pending alerts |
| `--success` | `#16a34a` (green-600) | `#4ade80` (green-400) | Autosave confirmation, math solver inline badge |
| `--focus-ring` | `#3b82f6` (blue-500) | `#38bdf8` (sky-400) | Explicit `:focus-visible` outline |

### 1.2 Spacing & Grid (4px Base Grid)
- `space-1`: 4px
- `space-2`: 8px
- `space-3`: 12px
- `space-4`: 16px
- `space-6`: 24px
- `space-8`: 32px

### 1.3 Radii
- `rounded-sm`: 6px (swatches, small pills)
- `rounded-md`: 8px (buttons, input fields)
- `rounded-lg`: 12px (dropdowns, popovers, modal dialogs)
- `rounded-full`: 9999px (color dots, circular action triggers)

### 1.4 Hit Target Standard
- **Minimum Interactive Target:** `32px × 32px` on desktop
- All icon-only buttons include `p-1.5` with minimum size containers.

### 1.5 Interactive States Required on All Controls
1. **Default:** Crisp contrast with surface.
2. **Hover:** Subtle tint background (`hover:bg-slate-100 dark:hover:bg-slate-800`).
3. **Active / Pressed:** Downward scale (`active:scale-95`).
4. **Selected:** High-contrast accent background + bold text/icon.
5. **Focus-visible:** `outline-none focus-visible:ring-2 focus-visible:ring-blue-500`.
6. **Disabled:** `opacity-40 pointer-events-none`.
