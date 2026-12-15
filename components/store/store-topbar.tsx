"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ShoppingCart } from "lucide-react";
import { cartCount, useCartStore } from "@/lib/store/cart-store";

interface StoreTopbarProps {
  slug: string;
  name: string;
  tagline: string;
  onOpenCart: () => void;
}

const noopSubscribe = () => () => {};

export function StoreTopbar({ slug, name, tagline, onOpenCart }: StoreTopbarProps) {
  const setStore = useCartStore((state) => state.setStore);
  const lines = useCartStore((state) => state.lines);

  useEffect(() => {
    setStore(slug);
  }, [slug, setStore]);

  // A sacola vem do localStorage: só conta depois da hidratação, para o HTML do servidor bater.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const count = hydrated ? cartCount(lines) : 0;

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-store-border bg-store-surface/95 px-4 py-3 backdrop-blur"
      style={{ paddingTop: "max(env(safe-area-inset-top), 0.75rem)" }}
    >
      <div className="min-w-0">
        <h1 className="truncate font-store-display text-lg">{name}</h1>
        <p className="truncate text-sm text-store-muted">{tagline}</p>
      </div>

      <button
        type="button"
        onClick={onOpenCart}
        aria-haspopup="dialog"
        aria-label={`Abrir sacola, ${count} ${count === 1 ? "item" : "itens"}`}
        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-transparent text-store-fg shadow-lg shadow-black/20 transition-shadow hover:shadow-xl"
      >
        <ShoppingCart className="h-5 w-5" aria-hidden="true" />
        {count > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-store-accent px-1 text-xs font-bold text-store-accent-foreground shadow-sm">
            {count}
          </span>
        )}
      </button>
    </header>
  );
}
