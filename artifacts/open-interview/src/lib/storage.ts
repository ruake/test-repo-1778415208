import { toast } from "../hooks/use-toast";
import type { PersistStorage, StorageValue } from "zustand/middleware";

function createSafeStorageImpl(storage: Storage): Storage {
  return {
    get length() { return storage.length; },
    clear: () => { try { storage.clear(); } catch { /* noop */ } },
    key: (i: number) => { try { return storage.key(i); } catch { return null; } },
    getItem: (name: string) => {
      try { return storage.getItem(name); } catch { return null; }
    },
    setItem: (name: string, value: string) => {
      try { storage.setItem(name, value); } catch (e) {
        const msg = e instanceof DOMException && e.name === 'QuotaExceededError'
          ? 'Storage is full. Some data may not be saved. Try clearing browser data.'
          : 'Failed to save data. Your changes may not persist.';
        console.error(`[Storage] Failed to write "${name}":`, e);
        toast({ title: 'Storage Error', description: msg, variant: 'destructive' });
      }
    },
    removeItem: (name: string) => {
      try { storage.removeItem(name); } catch { /* noop */ }
    },
  };
}

export function createSafeJSONStorage<T>(getStorage: () => Storage): PersistStorage<T> {
  const storage = createSafeStorageImpl(getStorage());
  return {
    getItem: (name: string): StorageValue<T> | null => {
      const raw = storage.getItem(name);
      if (raw === null) return null;
      try { return JSON.parse(raw) as StorageValue<T>; } catch {
        storage.removeItem(name);
        return null;
      }
    },
    setItem: (name: string, value: StorageValue<T>) => {
      try { storage.setItem(name, JSON.stringify(value)); } catch { /* toast already shown */ }
    },
    removeItem: (name: string) => {
      try { storage.removeItem(name); } catch { /* noop */ }
    },
  };
}
