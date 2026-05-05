import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useUIStore } from '../store/ui.store';

export function useGlobalKeyboardShortcuts() {
  const { openSearch, closeSearch, searchOpen } = useUIStore();
  const [, setLocation] = useLocation();
  const pendingG = useRef(false);
  const pendingGTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable;
      if (isEditable) return;

      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        openSearch();
        return;
      }

      if (e.key === 'Escape') {
        if (searchOpen) closeSearch();
        return;
      }

      if (pendingG.current) {
        pendingG.current = false;
        if (pendingGTimer.current) clearTimeout(pendingGTimer.current);

        switch (e.key.toLowerCase()) {
          case 'h': e.preventDefault(); setLocation('/'); break;
          case 'p': e.preventDefault(); setLocation('/practice'); break;
          case 'l': e.preventDefault(); setLocation('/learn'); break;
          case 'c': e.preventDefault(); setLocation('/learn/certs/cka'); break;
        }
        return;
      }

      if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey) {
        pendingG.current = true;
        pendingGTimer.current = setTimeout(() => { pendingG.current = false; }, 500);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (pendingGTimer.current) clearTimeout(pendingGTimer.current);
    };
  }, [openSearch, closeSearch, searchOpen, setLocation]);
}
