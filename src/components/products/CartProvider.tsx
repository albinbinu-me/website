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

export interface CartItem {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  imageUrl: string;
  price: number;
  mrp?: number;
  quantity: number;
  maxStock: number;
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotalInr: number;
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  updateQuantity: (slug: string, quantity: number) => void;
  removeItem: (slug: string) => void;
  clearCart: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const STORAGE_KEY = 'mod_decor_cart_v1';
const EMPTY_CART: CartItem[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_CART;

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

function getSnapshot(): CartItem[] {
  if (typeof window === 'undefined') {
    return EMPTY_CART;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_CART;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsed = Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY_CART;
    return cachedParsed;
  } catch {
    return EMPTY_CART;
  }
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function writeCart(next: CartItem[]) {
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
    // Ignore storage quota errors cleanly
  }
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const addItem = useCallback((item: Omit<CartItem, 'quantity'>, quantity = 1) => {
    const safeQty = Math.max(1, Math.min(quantity, Math.max(1, item.maxStock)));
    const current = getSnapshot();
    const existing = current.find((entry) => entry.slug === item.slug);
    const next = existing
      ? current.map((entry) =>
          entry.slug === item.slug
            ? {
                ...entry,
                price: item.price,
                mrp: item.mrp,
                maxStock: item.maxStock,
                quantity: Math.min(Math.max(1, item.maxStock), entry.quantity + safeQty),
              }
            : entry,
        )
      : [...current, { ...item, quantity: safeQty }];
    writeCart(next);
    setDrawerOpen(true);
    trackCustomerEvent({
      eventType: 'add_to_cart',
      productSlug: item.slug,
      categorySlug: item.categorySlug,
    });
  }, []);

  const updateQuantity = useCallback((slug: string, quantity: number) => {
    const current = getSnapshot();
    if (quantity <= 0) {
      writeCart(current.filter((entry) => entry.slug !== slug));
      return;
    }
    writeCart(
      current.map((entry) =>
        entry.slug === slug
          ? { ...entry, quantity: Math.min(Math.max(1, entry.maxStock), quantity) }
          : entry,
      ),
    );
  }, []);

  const removeItem = useCallback((slug: string) => {
    const current = getSnapshot();
    writeCart(current.filter((entry) => entry.slug !== slug));
  }, []);

  const clearCart = useCallback(() => {
    writeCart([]);
  }, []);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalInr = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotalInr,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider.');
  }
  return ctx;
}
