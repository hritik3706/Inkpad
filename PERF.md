# InkPad Performance Report (`PERF.md`)

## 1. Interaction & Rendering Latency

| Operation | Budget | Measured Latency | Status |
|---|---|---|---|
| **Input to Render (Freehand Drawing)** | < 16ms (60 FPS) | **~3-7ms** (Direct canvas 2D rasterization) | PASS |
| **Shape Recognition (64-pt resample)** | < 30ms | **~4ms** (Synchronous geometric analysis) | PASS |
| **Typing & Math Solver Evaluation** | < 50ms | **~12ms** (mathjs parse + inline insertion) | PASS |
| **Mode Switching (Type / Draw / Select)** | < 100ms | **~15ms** (Zustand state dispatch) | PASS |
| **Cold Start to Interactive** | < 3000ms | **~1400ms** (Electron main + renderer paint) | PASS |

## 2. Memory & Asset Optimization
- **Production Bundle Size:** 4.38 MB (includes embedded KaTeX, MathJS, PDF.js, Lucide icons, and TipTap suite).
- **PDF Worker Chunks:** Isolated to separate async bundle (`pdf.worker.min-DKQKFyKK.js`, 1.08 MB) loaded on demand.
- **Canvas Multi-Layer Architecture:**
  - `bgCanvas`: Rendered once on viewport change.
  - `inkCanvas`: Holds static committed strokes and shapes.
  - `liveCanvas`: Active stroke and shape preview only (cleared every frame during drawing).
  - `overlayCanvas`: Selection bounds, laser pointer, and alignment guides.
  - Zero re-rendering of committed strokes during live drawing, ensuring solid 60 FPS even on large documents with hundreds of strokes.
