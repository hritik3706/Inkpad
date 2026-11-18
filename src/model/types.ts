export interface Point {
  x: number;
  y: number;
  t?: number;
  p?: number; // simulated pressure 0..1
}

export interface Transform {
  x: number;
  y: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
}

export type ToolMode = 'type' | 'draw' | 'select' | 'pan' | 'annotate';

export type BrushType =
  | 'ballpoint'
  | 'fountain'
  | 'brush-pen'
  | 'fine-liner'
  | 'pencil'
  | 'marker'
  | 'highlighter'
  | 'chalk';

export type DrawTool =
  | BrushType
  | 'eraser-stroke'
  | 'eraser-precise'
  | 'shape-line'
  | 'shape-arrow'
  | 'shape-double-arrow'
  | 'shape-rect'
  | 'shape-square'
  | 'shape-roundedRect'
  | 'shape-ellipse'
  | 'shape-circle'
  | 'shape-triangle'
  | 'shape-diamond'
  | 'shape-star'
  | 'shape-heart'
  | 'shape-cloud'
  | 'shape-speech-bubble'
  | 'shape-polyline'
  | 'textbox'
  | 'sticky'
  | 'stamp'
  | 'ruler'
  | 'copy-region'
  | 'redaction';

export interface Stroke {
  id: string;
  kind: 'stroke';
  tool: BrushType | 'pen' | 'fountain' | 'highlighter';
  points: Point[];
  rawPoints?: Point[]; // kept for re-smoothing
  color: string;
  width: number;
  opacity: number;
  smoothing: number;
  blend: 'normal' | 'multiply';
  transform: Transform;
  zIndex: number;
  groupId?: string;
  locked?: boolean;
}

export type ShapeType =
  | 'line'
  | 'arrow'
  | 'double-arrow'
  | 'rect'
  | 'square'
  | 'roundedRect'
  | 'ellipse'
  | 'circle'
  | 'triangle'
  | 'right-triangle'
  | 'diamond'
  | 'parallelogram'
  | 'trapezoid'
  | 'pentagon'
  | 'hexagon'
  | 'octagon'
  | 'star'
  | 'heart'
  | 'cloud'
  | 'speech-bubble'
  | 'polyline'
  | 'redaction';

export interface Shape {
  id: string;
  kind: 'shape';
  shapeType: ShapeType;
  x: number;
  y: number;
  width: number;
  height: number;
  points?: Point[]; // for polyline
  strokeColor: string;
  strokeWidth: number;
  dashStyle?: 'solid' | 'dashed' | 'dotted';
  fillColor?: string;
  fillOpacity?: number;
  opacity: number;
  text?: string; // Double click to type text inside shape
  textColor?: string;
  fontSize?: number;
  fontFamily?: string;
  transform: Transform;
  zIndex: number;
  groupId?: string;
  locked?: boolean;
  originalStroke?: Stroke;
  alternatives?: ShapeType[];
  connectionPorts?: { id: string; x: number; y: number }[];
  connectedTargetId?: string;
}

export interface TextBox {
  id: string;
  kind: 'textbox';
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  fontSize: number;
  fontFamily: string;
  color: string;
  backgroundColor?: string;
  transform: Transform;
  zIndex: number;
  groupId?: string;
  locked?: boolean;
}

export interface StickyNote {
  id: string;
  kind: 'sticky';
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: string; // e.g. yellow, pink, green, blue
  collapsed?: boolean;
  transform: Transform;
  zIndex: number;
  groupId?: string;
  locked?: boolean;
}

export interface ImageObject {
  id: string;
  kind: 'image';
  assetId: string;
  src?: string; // data url or cached object url
  x: number;
  y: number;
  width: number;
  height: number;
  crop?: { x: number; y: number; width: number; height: number };
  opacity: number;
  transform: Transform;
  zIndex: number;
  groupId?: string;
  locked?: boolean;
}

export interface Stamp {
  id: string;
  kind: 'stamp';
  stampType: 'check' | 'cross' | 'question' | 'exclamation' | 'star' | 'comment' | 'custom';
  customText?: string;
  x: number;
  y: number;
  size: number;
  color: string;
  transform: Transform;
  zIndex: number;
  groupId?: string;
  locked?: boolean;
}

export type PageObject = Stroke | Shape | TextBox | StickyNote | ImageObject | Stamp;

export type Background =
  | { type: 'blank'; color: string }
  | {
      type: 'lined' | 'grid' | 'dotted' | 'cornell';
      color: string;
      spacing: number;
      dotColor?: string;
      dotRadius?: number;
      ruledLineColor?: string;
      marginColor?: string;
    }
  | { type: 'image'; assetId: string; src?: string }
  | { type: 'pdf'; assetId: string; pageIndex: number; src?: string };

export interface AnnotationItem {
  id: string;
  pageIndex: number;
  type: 'highlight' | 'ink' | 'comment' | 'callout' | 'stamp' | 'measure' | 'redact';
  targetObjectId?: string;
  anchorText?: string;
  comment?: string;
  status: 'open' | 'resolved';
  author: string;
  createdAt: string;
  color: string;
  x?: number;
  y?: number;
}

export interface Page {
  id: string;
  size: { width: number; height: number };
  background: Background;
  textDoc: any | null; // Tiptap JSON document
  objects: PageObject[];
  annotations?: AnnotationItem[];
  viewport: { x: number; y: number; zoom: number };
}

export interface Notebook {
  id: string;
  name: string;
  color?: string;
  coverStyle?: 'minimal' | 'leather' | 'gradient' | 'classic';
  createdAt: string;
}

export interface Note {
  id: string;
  schemaVersion: number;
  title: string;
  notebookId: string | null;
  tags: string[];
  pinned: boolean;
  isEncrypted?: boolean;
  encryptionSalt?: string;
  mode: 'document' | 'canvas';
  pages: Page[];
  createdAt: string; // ISO 8601
  updatedAt: string;
  deletedAt: string | null;
}

export interface PenPreset {
  id: string;
  name: string;
  tool: BrushType | 'pen' | 'fountain' | 'highlighter';
  color: string;
  width: number;
  opacity: number;
  smoothing: number;
}

export interface HandwritingFont {
  id: string;
  name: string;
  fontFamily: string;
  preview: string;
}

export interface HandwritingConfig {
  enabled: boolean;
  fontId: string;
  naturalness: number; // 0..100
  slant: number; // -10..+15
  inkPreset: 'ballpoint' | 'fountain' | 'pencil' | 'gel' | 'marker';
  color: string;
  onRuledLines: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'paper' | 'midnight' | 'system';
  invertDarkPage: boolean;
  stabilization: number; // 0..100
  shapeSnapping: boolean;
  shapeSnapDelay: number; // ms, default 400
  pressureSimulation: boolean;
  clickLock: boolean;
  cursorStyle: 'crosshair' | 'dot' | 'brush-circle';
  twoFingerScroll: 'pan' | 'zoom';
  pinchGesture: 'zoom' | 'none';
  threeFingerSwipe: 'undo-redo' | 'none';
  autosaveInterval: number; // ms, default 3000
  defaultNotebookId: string | null;
  snipHotkey: string;
  snipDelay: number;
  copyResolution: number; // 1, 2, 3
  fontFamily: string;
  fontSize: number;
  onboardingCompleted: boolean;
  typedMathEnabled: boolean;
}
