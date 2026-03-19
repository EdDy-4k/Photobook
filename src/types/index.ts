// ─── Units & Dimensions ─────────────────────────────────────────────────────

export type Unit = 'in' | 'mm';
export type DPI = 72 | 150 | 300;

export interface PageDimensions {
  width: number;
  height: number;
  unit: Unit;
}

export interface Margins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface BookConfig {
  dimensions: PageDimensions;
  margins: Margins;
  spreadMode: boolean;
  dpi: DPI;
}

// ─── Layout & Frames ────────────────────────────────────────────────────────

/** All positional values are normalised 0–1 relative to the page area */
export interface Frame {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutPreset {
  id: string;
  name: string;
  frames: Frame[];
  isCustom: boolean;
  createdAt: number;
}

// ─── Crop / Pan State ───────────────────────────────────────────────────────

export interface CropState {
  translateX: number;
  translateY: number;
  scale: number;
}

// ─── Page ───────────────────────────────────────────────────────────────────

export interface PageState {
  id: string;
  index: number;
  frames: Frame[];
  /** frame.id → media fileName */
  frameImageMap: Record<string, string>;
  frameCropState: Record<string, CropState>;
}

// ─── Project ─────────────────────────────────────────────────────────────────

export interface ProjectState {
  id: 'singleton';
  config: BookConfig;
  pages: PageState[];
  currentPageIndex: number;
  updatedAt: number;
}

// ─── Media ──────────────────────────────────────────────────────────────────

export interface MediaItem {
  fileName: string;
  file: File;
  thumbnailUrl: string;
  width: number;
  height: number;
}

// ─── Export ─────────────────────────────────────────────────────────────────

export type ExportWorkerMessage =
  | { type: 'progress'; page: number; total: number }
  | { type: 'done'; pdfBytes: ArrayBuffer }
  | { type: 'error'; message: string };

export interface ExportWorkerInput {
  pages: PageState[];
  config: BookConfig;
  mediaFiles: { fileName: string; arrayBuffer: ArrayBuffer }[];
}
