import { useEffect } from 'react';
import { useBookStore } from '../store/bookStore';

export function useHotkeys() {
  const { currentPageIndex, pages, selectedFrameId, cropFrameId, goToPage, clearFrameImage, exitCrop } =
    useBookStore();

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          goToPage(currentPageIndex - 1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          goToPage(currentPageIndex + 1);
          break;
        case 'Delete':
        case 'Backspace':
          if (selectedFrameId && !cropFrameId) {
            e.preventDefault();
            clearFrameImage(selectedFrameId);
          }
          break;
        case 'Escape':
          if (cropFrameId) exitCrop();
          break;
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPageIndex, pages.length, selectedFrameId, cropFrameId, goToPage, clearFrameImage, exitCrop]);
}
