import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { LayoutPreset, ProjectState, BookConfig, PageState } from '../types';

// ─── DB Schema ──────────────────────────────────────────────────────────────

interface ThumbnailRecord {
  fileName: string;
  blob: Blob;
  blobUrl: string;
  width: number;
  height: number;
  createdAt: number;
}

interface PhotobookDB extends DBSchema {
  presets: {
    key: string;
    value: LayoutPreset;
    indexes: { 'by-created': number };
  };
  projectState: {
    key: 'singleton';
    value: ProjectState;
  };
  thumbnails: {
    key: string;
    value: ThumbnailRecord;
  };
}

// ─── Singleton connection ────────────────────────────────────────────────────

const DB_NAME = 'photobook-studio';
const DB_VERSION = 1;
let _db: IDBPDatabase<PhotobookDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<PhotobookDB>> {
  if (_db) return _db;
  _db = await openDB<PhotobookDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('presets')) {
        const s = db.createObjectStore('presets', { keyPath: 'id' });
        s.createIndex('by-created', 'createdAt');
      }
      if (!db.objectStoreNames.contains('projectState')) {
        db.createObjectStore('projectState', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('thumbnails')) {
        db.createObjectStore('thumbnails', { keyPath: 'fileName' });
      }
    },
  });
  return _db;
}

// ─── Defaults ────────────────────────────────────────────────────────────────

export const DEFAULT_BOOK_CONFIG: BookConfig = {
  dimensions: { width: 12, height: 8, unit: 'in' },
  margins: { top: 0.25, bottom: 0.25, left: 0.25, right: 0.25 },
  spreadMode: false,
  dpi: 300,
};

export function makeEmptyPage(index: number): PageState {
  return {
    id: crypto.randomUUID(),
    index,
    frames: [],
    frameImageMap: {},
    frameCropState: {},
  };
}

export const DEFAULT_PROJECT: ProjectState = {
  id: 'singleton',
  config: DEFAULT_BOOK_CONFIG,
  pages: [makeEmptyPage(0)],
  currentPageIndex: 0,
  updatedAt: Date.now(),
};

// ─── Project helpers ─────────────────────────────────────────────────────────

export async function loadProjectState(): Promise<ProjectState> {
  const db = await getDB();
  return (await db.get('projectState', 'singleton')) ?? DEFAULT_PROJECT;
}

export async function persistProjectState(state: ProjectState): Promise<void> {
  const db = await getDB();
  await db.put('projectState', { ...state, updatedAt: Date.now() });
}

// ─── Preset helpers ──────────────────────────────────────────────────────────

export async function getAllPresets(): Promise<LayoutPreset[]> {
  const db = await getDB();
  return db.getAllFromIndex('presets', 'by-created');
}

export async function savePreset(preset: LayoutPreset): Promise<void> {
  const db = await getDB();
  await db.put('presets', preset);
}

export async function deletePreset(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('presets', id);
}

// ─── Thumbnail helpers ───────────────────────────────────────────────────────

const THUMB_W = 240;

// In-memory cache of live blob URLs (these die on page reload — we rebuild from DB)
const _thumbUrlCache = new Map<string, string>();

export async function getOrCreateThumbnail(file: File): Promise<string> {
  // 1. Check in-memory cache first (fastest)
  if (_thumbUrlCache.has(file.name)) {
    return _thumbUrlCache.get(file.name)!;
  }

  const db = await getDB();

  // 2. Check IndexedDB — reconstruct a fresh blob URL from the stored blob
  const existing = await db.get('thumbnails', file.name);
  if (existing?.blob) {
    const freshUrl = URL.createObjectURL(existing.blob);
    _thumbUrlCache.set(file.name, freshUrl);
    return freshUrl;
  }

  // 3. Generate thumbnail fresh using a regular <canvas> (works everywhere)
  const img = await loadImageElement(file);
  const ratio = img.naturalHeight / img.naturalWidth;
  const thumbH = Math.round(THUMB_W * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = THUMB_W;
  canvas.height = thumbH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(img, 0, 0, THUMB_W, thumbH);

  // Convert to blob
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => b ? resolve(b) : reject(new Error('canvas.toBlob returned null')),
      'image/jpeg',
      0.8
    );
  });

  const blobUrl = URL.createObjectURL(blob);
  _thumbUrlCache.set(file.name, blobUrl);

  // Store blob (not the URL — URLs don't survive page reload)
  await db.put('thumbnails', {
    fileName: file.name,
    blob,
    blobUrl, // stored for reference but rebuilt fresh on next load
    width: THUMB_W,
    height: thumbH,
    createdAt: Date.now(),
  });

  return blobUrl;
}

// Helper: load a File into an HTMLImageElement reliably
function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Failed to load image: ${file.name}`)); };
    img.src = url;
  });
}
