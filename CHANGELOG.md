# InkPad Changelog

## [1.1.0] - 2026-11-18 — UI/UX Overhaul & Trackpad Polish

### Added
- **Unified Design System Tokens:** Full light and dark theme semantic color tokens (`--bg-app`, `--surface-1/2/3`, `--border-subtle/strong`, `--text-primary/secondary/muted`, `--accent`, `--warning`, `--success`, `--focus-ring`) adhering to WCAG 2.2 AA.
- **Accessible Focus Rings:** Standardized `.focus-ring` utility with high-contrast outlines for keyboard navigation.
- **Tool Drawer Popover:** Elegant dropdown organizing all 4 brushes, 2 erasers, 9 geometric shapes, and 3 annotation tools in Draw mode.
- **More Utilities Menu (`...`):** Clean popover hosting Precision Zoom Window (`Z`), Screen Annotate Overlay (`Ctrl+Shift+A`), Ink Replay, Presentation Mode, and Quick Export.
- **Instant Math Auto-Solve:** Expressions ending in `=` now calculate and insert answers immediately inline without requiring confirmation.
- **DwellDetector Suite:** Anchor-based 0.75s dwell detector ensuring hold-to-snap shapes work effortlessly with trackpad micro-jitter.

### Changed
- **Main Toolbar Layout:** Replaced the 31-item horizontal row with an ergonomic 6-group layout (Modes, Tool Drawer, Trackpad Tools, Styling, History, More).
- **TitleBar:** Added accessible rename affordance with pencil indicator, standardized tab close buttons, and high-contrast tab states.
- **StatusBar:** Polished status indicators, increased dark mode text contrast from 2.8:1 to > 5.5:1, and added accessible page pager.
- **Hit Targets:** Standardized all interactive elements to at least 32px × 32px minimum desktop hit target.

### Fixed
- **Shape Recognition Failures:** Resampled paths to 64 evenly spaced points and introduced corner-first detection so rectangles and squares snap reliably without being misclassified as ellipses.
- **Hold-to-Snap Reset Bug:** Resolved issue where pointer movement within 6px reset the dwell timer, enabling natural hold-to-snap.
- **Dark Mode Contrast:** Fixed unreadable slate-400 text on slate-900 surfaces.
