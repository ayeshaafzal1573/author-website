"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export type CartBook = { id: string; slug: string; title: string; price: number; coverImageUrl: string | null; author: string | null; stock: number };
export type CartItem = CartBook & { quantity: number };

const KEY = "cart.v1";
const MAX_PER_ITEM = 20;

// localStorage-backed store so every component (header badge, cart page, checkout) stays in sync.
let memory: CartItem[] | null = null;
const listeners = new Set<() => void>();
function read(): CartItem[] {
  if (memory) return memory;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    memory = Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.id === "string" && Number(i.quantity) > 0) : [];
  } catch {
    memory = [];
  }
  return memory!;
}
function write(items: CartItem[]) {
  memory = items;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* storage unavailable (private mode) — cart still works for this visit */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      memory = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}
const EMPTY: CartItem[] = [];
const noopSubscribe = () => () => {};

type CartApi = {
  items: CartItem[];
  ready: boolean;
  count: number;
  subtotal: number;
  add: (book: CartBook, quantity?: number) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  replace: (items: CartItem[]) => void;
};
const CartContext = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  // true only after hydration, so the server-rendered header never shows a stale count
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const add = useCallback((book: CartBook, quantity = 1) => {
    const current = read();
    const existing = current.find((i) => i.id === book.id);
    const limit = Math.min(MAX_PER_ITEM, Math.max(1, book.stock));
    if (existing) write(current.map((i) => (i.id === book.id ? { ...i, ...book, quantity: Math.min(limit, i.quantity + quantity) } : i)));
    else write([...current, { ...book, quantity: Math.min(limit, quantity) }]);
  }, []);
  const setQuantity = useCallback((id: string, quantity: number) => {
    write(read().map((i) => (i.id === id ? { ...i, quantity: Math.max(1, Math.min(Math.min(MAX_PER_ITEM, i.stock || MAX_PER_ITEM), quantity)) } : i)));
  }, []);
  const remove = useCallback((id: string) => write(read().filter((i) => i.id !== id)), []);
  const clear = useCallback(() => write([]), []);
  const replace = useCallback((next: CartItem[]) => write(next), []);

  const value = useMemo<CartApi>(
    () => ({
      items,
      ready,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
      replace,
    }),
    [items, ready, add, setQuantity, remove, clear, replace],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

export function AddToCartButton({ book, className, buyNow = false, label }: { book: CartBook; className?: string; buyNow?: boolean; label?: string }) {
  const { add } = useCart();
  const { toast } = useToast();
  const router = useRouter();
  return (
    <button
      type="button"
      className={className ?? "btn-primary"}
      onClick={() => {
        add(book);
        if (buyNow) router.push("/checkout");
        else toast(`“${book.title}” added to your cart`);
      }}
    >
      {label ?? (buyNow ? "Buy now" : "Add to cart")}
    </button>
  );
}

export function CartLink({ className }: { className?: string }) {
  const { count, ready } = useCart();
  return (
    <Link href="/cart" className={cn("relative inline-flex items-center gap-2 text-[0.78rem] uppercase tracking-[0.16em] text-ink/80 hover:text-ink", className)} aria-label={`Cart${ready && count ? `, ${count} item${count === 1 ? "" : "s"}` : ""}`}>
      <svg viewBox="0 0 24 24" aria-hidden className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.3">
        <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" />
        <path d="M9 10V6a3 3 0 0 1 6 0v4" />
      </svg>
      {ready && count > 0 && <span className="absolute -right-2.5 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[0.62rem] font-medium tracking-normal text-white">{count}</span>}
    </Link>
  );
}
