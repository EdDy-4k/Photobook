// ─── Units & Dimensions ──────────────────────────────────────────────────────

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

// ─── Layout & Frames ─────────────────────────────────────────────────────────

export interface Frame {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex?: number;
  style?: { borderWidth?: number; borderColor?: string; borderRadius?: number };
}

export interface LayoutPreset {
  id: string;
  name: string;
  frames: Frame[];
  isCustom: boolean;
  createdAt: number;
}

// ─── Crop / Pan State ────────────────────────────────────────────────────────

export interface CropState {
  translateX: number;
  translateY: number;
  scale: number;
}

// ─── Background ──────────────────────────────────────────────────────────────

export type BgType = 'solid' | 'gradient';

export interface PageBackground {
  type: BgType;
  /** solid: one color; gradient: start color */
  color: string;
  /** gradient end color */
  color2?: string;
  /** gradient angle in degrees */
  angle?: number;
}

// ─── Page ────────────────────────────────────────────────────────────────────

export interface PageState {
  id: string;
  index: number;
  frames: Frame[];
  frameImageMap: Record<string, string>;
  frameCropState: Record<string, CropState>;
  /** Optional per-page background */
  background?: PageBackground;
}

// ─── Project ─────────────────────────────────────────────────────────────────

export interface ProjectState {
  id: 'singleton';
  config: BookConfig;
  pages: PageState[];
  currentPageIndex: number;
  updatedAt: number;
}

// ─── Media ───────────────────────────────────────────────────────────────────

export interface MediaItem {
  fileName: string;
  file: File;
  thumbnailUrl: string;
  width: number;
  height: number;
}

// ─── Export ──────────────────────────────────────────────────────────────────

export type ExportWorkerMessage =
  | { type: 'progress'; page: number; total: number }
  | { type: 'done'; pdfBytes: ArrayBuffer }
  | { type: 'error'; message: string };

export interface ExportWorkerInput {
  pages: PageState[];
  config: BookConfig;
  mediaFiles: { fileName: string; arrayBuffer: ArrayBuffer }[];
}