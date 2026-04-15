import { create } from 'zustand';
import type { BookConfig, Frame, PageState, CropState, ProjectState, PageBackground } from '../types';
import { makeEmptyPage, persistProjectState } from './db';

interface BookStore {
  config: BookConfig;
  pages: PageState[];
  currentPageIndex: number;
  selectedFrameId: string | null;
  cropFrameId: string | null;
  isExporting: boolean;
  exportProgress: number;

  hydrate: (project: ProjectState) => void;
  setConfig: (config: BookConfig) => void;

  goToPage: (index: number) => void;
  addPage: () => void;
  deletePage: (index: number) => void;
  reorderPages: (fromIndex: number, toIndex: number) => void;

  setFrames: (pageIndex: number, frames: Frame[]) => void;
  selectFrame: (frameId: string | null) => void;
  clearFrameImage: (frameId: string) => void;
  assignImage: (frameId: string, fileName: string) => void;

  enterCrop: (frameId: string) => void;
  exitCrop: () => void;
  updateCrop: (frameId: string, crop: CropState) => void;

  setPageBackground: (pageIndex: number, bg: PageBackground | undefined) => void;

  setExporting: (v: boolean) => void;
  setExportProgress: (n: number) => void;

  applyLayoutPreset: (pageIndex: number, framePresets: { x: number, y: number, width: number, height: number, zIndex?: number }[]) => void;
  
  // NEW: The Autofill Brain
  autofillPage: (pageIndex: number, allAvailableFiles: string[]) => void;
}

function persist(get: () => BookStore) {
  const { config, pages, currentPageIndex } = get();
  persistProjectState({
    id: 'singleton',
    config,
    pages,
    currentPageIndex,
    updatedAt: Date.now(),
  }).catch(console.error);
}

export const useBookStore = create<BookStore>((set, get) => ({
  config: {
    dimensions: { width: 12, height: 8, unit: 'in' },
    margins: { top: 0.25, bottom: 0.25, left: 0.25, right: 0.25 },
    spreadMode: false,
    dpi: 300,
  },
  pages: [makeEmptyPage(0)],
  currentPageIndex: 0,
  selectedFrameId: null,
  cropFrameId: null,
  isExporting: false,
  exportProgress: 0,

  hydrate: (project) => set({
    config: project.config,
    pages: project.pages,
    currentPageIndex: project.currentPageIndex,
  }),

  setConfig: (config) => { set({ config }); persist(get); },

  goToPage: (index) => {
    const { pages } = get();
    const clamped = Math.max(0, Math.min(pages.length - 1, index));
    set({ currentPageIndex: clamped, selectedFrameId: null, cropFrameId: null });
    persist(get);
  },

  addPage: () => {
    const { pages } = get();
    const newPage = makeEmptyPage(pages.length);
    const updated = [...pages, newPage];
    set({ pages: updated, currentPageIndex: updated.length - 1 });
    persist(get);
  },

  deletePage: (index) => {
    const { pages, currentPageIndex } = get();
    if (pages.length <= 1) return;
    const updated = pages
      .filter((_, i) => i !== index)
      .map((p, i) => ({ ...p, index: i }));
    const nextIndex = Math.min(currentPageIndex, updated.length - 1);
    set({ pages: updated, currentPageIndex: nextIndex });
    persist(get);
  },

  reorderPages: (fromIndex, toIndex) => {
    const { pages, currentPageIndex } = get();
    if (fromIndex === toIndex) return;
    const updated = [...pages];
    const [moved] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, moved);
    const reindexed = updated.map((p, i) => ({ ...p, index: i }));
    let newCurrent = currentPageIndex;
    if (currentPageIndex === fromIndex) {
      newCurrent = toIndex;
    } else if (fromIndex < currentPageIndex && toIndex >= currentPageIndex) {
      newCurrent = currentPageIndex - 1;
    } else if (fromIndex > currentPageIndex && toIndex <= currentPageIndex) {
      newCurrent = currentPageIndex + 1;
    }
    set({ pages: reindexed, currentPageIndex: newCurrent });
    persist(get);
  },

  setFrames: (pageIndex, frames) => {
    const { pages } = get();
    const updated = pages.map((p) =>
      p.index === pageIndex ? { ...p, frames } : p
    );
    set({ pages: updated });
    persist(get);
  },

  selectFrame: (frameId) => set({ selectedFrameId: frameId }),

  clearFrameImage: (frameId) => {
    const { pages, currentPageIndex } = get();
    const updated = pages.map((p, i) => {
      if (i !== currentPageIndex) return p;
      const map = { ...p.frameImageMap };
      delete map[frameId];
      const crop = { ...p.frameCropState };
      delete crop[frameId];
      return { ...p, frameImageMap: map, frameCropState: crop };
    });
    set({ pages: updated });
    persist(get);
  },

  assignImage: (frameId, fileName) => {
    const { pages, currentPageIndex } = get();
    const updated = pages.map((p, i) => {
      if (i !== currentPageIndex) return p;
      return {
        ...p,
        frameImageMap: { ...p.frameImageMap, [frameId]: fileName },
        frameCropState: {
          ...p.frameCropState,
          [frameId]: { translateX: 0, translateY: 0, scale: 1 },
        },
      };
    });
    set({ pages: updated });
    persist(get);
  },

  enterCrop: (frameId) => set({ cropFrameId: frameId }),
  exitCrop: () => set({ cropFrameId: null }),

  updateCrop: (frameId, crop) => {
    const { pages, currentPageIndex } = get();
    const updated = pages.map((p, i) => {
      if (i !== currentPageIndex) return p;
      return { ...p, frameCropState: { ...p.frameCropState, [frameId]: crop } };
    });
    set({ pages: updated });
    persist(get);
  },

  setPageBackground: (pageIndex, bg) => {
    const { pages } = get();
    const updated = pages.map((p, i) =>
      i === pageIndex ? { ...p, background: bg } : p
    );
    set({ pages: updated });
    persist(get);
  },

  setExporting: (v) => set({ isExporting: v, exportProgress: 0 }),
  setExportProgress: (n) => set({ exportProgress: n }),

  applyLayoutPreset: (pageIndex, framePresets) => {
    const { pages } = get();
    const updated = pages.map((p, i) => {
      if (i !== pageIndex) return p;

      const oldFrameIds = p.frames.map(f => f.id);
      const oldImages = oldFrameIds.map(id => p.frameImageMap[id]).filter(Boolean);

      const newFrames: Frame[] = framePresets.map((fp, index) => ({
        id: `frame_${Date.now()}_${index}`,
        ...fp,
        zIndex: fp.zIndex ?? index + 1
      }));

      const newImageMap: Record<string, string> = {};
      const newCropState: Record<string, CropState> = {};

      newFrames.forEach((frame, index) => {
        if (oldImages[index]) {
          newImageMap[frame.id] = oldImages[index];
          newCropState[frame.id] = { translateX: 0, translateY: 0, scale: 1 };
        }
      });

      return {
        ...p,
        frames: newFrames,
        frameImageMap: newImageMap,
        frameCropState: newCropState
      };
    });

    set({ pages: updated, selectedFrameId: null, cropFrameId: null });
    persist(get);
  },

  // NEW: The Autofill Logic
  autofillPage: (pageIndex, allAvailableFiles) => {
    const { pages } = get();

    // 1. Find all images currently used anywhere in the book
    const usedImages = new Set<string>();
    pages.forEach(p => {
      Object.values(p.frameImageMap).forEach(fileName => {
        if (fileName) usedImages.add(fileName);
      });
    });

    // 2. Filter out used images, and sort the rest by filename
    const unusedImages = allAvailableFiles
      .filter(fileName => !usedImages.has(fileName))
      .sort((a, b) => a.localeCompare(b));

    if (unusedImages.length === 0) return; // No images left to autofill!

    // 3. Find the current page and update it
    const updated = pages.map((p, i) => {
      if (i !== pageIndex) return p;

      // Find all frames on this page that don't have an image yet
      const emptyFrames = p.frames.filter(f => !p.frameImageMap[f.id]);
      if (emptyFrames.length === 0) return p; // Page is already full

      // Shuffle the empty frames so the sorted images drop in randomly
      const randomizedFrames = [...emptyFrames].sort(() => Math.random() - 0.5);

      const newImageMap = { ...p.frameImageMap };
      const newCropState = { ...p.frameCropState };

      // Plop the images into the frames
      let imageIndex = 0;
      for (const frame of randomizedFrames) {
        if (imageIndex < unusedImages.length) {
          newImageMap[frame.id] = unusedImages[imageIndex];
          newCropState[frame.id] = { translateX: 0, translateY: 0, scale: 1 };
          imageIndex++;
        }
      }

      return {
        ...p,
        frameImageMap: newImageMap,
        frameCropState: newCropState
      };
    });

    set({ pages: updated });
    persist(get);
  }
}));