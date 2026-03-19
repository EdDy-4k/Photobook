import { create } from 'zustand';
import type { MediaItem } from '../types';
import { getOrCreateThumbnail } from './db';

interface MediaStore {
  items: MediaItem[];
  isLoading: boolean;
  addFiles: (files: File[]) => Promise<void>;
  removeFile: (fileName: string) => void;
  getFile: (fileName: string) => File | undefined;
}

export const useMediaStore = create<MediaStore>((set, get) => ({
  items: [],
  isLoading: false,

  addFiles: async (files) => {
    set({ isLoading: true });
    const existing = new Set(get().items.map((i) => i.fileName));
    const newFiles = files.filter((f) => !existing.has(f.name));

    const newItems: MediaItem[] = [];
    for (const file of newFiles) {
      try {
        const thumbnailUrl = await getOrCreateThumbnail(file);
        const bmp = await createImageBitmap(file);
        newItems.push({
          fileName: file.name,
          file,
          thumbnailUrl,
          width: bmp.width,
          height: bmp.height,
        });
        bmp.close();
      } catch (e) {
        console.error(`Failed to process ${file.name}:`, e);
      }
    }

    set((s) => ({ items: [...s.items, ...newItems], isLoading: false }));
  },

  removeFile: (fileName) => {
    set((s) => ({ items: s.items.filter((i) => i.fileName !== fileName) }));
  },

  getFile: (fileName) => {
    return get().items.find((i) => i.fileName === fileName)?.file;
  },
}));
