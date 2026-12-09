'use client';

import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { trackCustomerEvent } from '@/lib/track-activity';

export interface ShortlistItem {
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  imageUrl: string;
  price?: number;
  mrp?: number;
}

interface ShortlistContextValue {
  items: ShortlistItem[];
  isSaved: (slug: string) => boolean;
  toggleItem: (item: ShortlistItem) => void;
  removeItem: (slug: string) => void;
  clearAll: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const STORAGE_KEY = 'mod_decor_shortlist_v1';
const EMPTY_ITEMS: ShortlistItem[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: ShortlistItem[] = EMPTY_ITEMS;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedRaw = null;
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

function getSnapshot(): ShortlistItem[] {
  if (typeof window === 'undefined') {
    return EMPTY_ITEMS;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_ITEMS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsed = Array.isArray(parsed) ? (parsed as ShortlistItem[]) : EMPTY_ITEMS;
    return cachedParsed;
  } catch {
    return EMPTY_ITEMS;
  }
}

function getServerSnapshot(): ShortlistItem[] {
  return EMPTY_ITEMS;
}

function writeStore(next: ShortlistItem[]) {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedParsed = next;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    emitChange();
  } catch {
    // Ignore storage quota errors
  }
}

const ShortlistContext = createContext<ShortlistContextValue | null>(null);

export function ShortlistProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isSaved = useCallback(
    (slug: string) => items.some((entry) => entry.slug === slug),
    [items],
  );

  const toggleItem = useCallback((item: ShortlistItem) => {
    const current = getSnapshot();
    const exists = current.some((entry) => entry.slug === item.slug);
    const next = exists
      ? current.filter((entry) => entry.slug !== item.slug)
      : [item, ...current].slice(0, 25);
    writeStore(next);
    if (!exists) {
      trackCustomerEvent({ eventType: 'shortlist_add', productSlug: item.slug });
    }
  }, []);

  const removeItem = useCallback((slug: string) => {
    const current = getSnapshot();
    writeStore(current.filter((entry) => entry.slug !== slug));
  }, []);

  const clearAll = useCallback(() => {
    writeStore(EMPTY_ITEMS);
  }, []);

  return (
    <ShortlistContext.Provider
      value={{
        items,
        isSaved,
        toggleItem,
        removeItem,
        clearAll,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
      }}
    >
      {children}
    </ShortlistContext.Provider>
  );
}

export function useShortlist(): ShortlistContextValue {
  const ctx = useContext(ShortlistContext);
  if (!ctx) {
    throw new Error('useShortlist must be used inside ShortlistProvider');
  }
  return ctx;
}
