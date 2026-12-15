"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { whatsappDigits } from "@/lib/whatsapp";
import { useCartStore } from "@/lib/store/cart-store";
import type { Product, StorePublic } from "@/lib/api/types";
import { StoreTopbar } from "./store-topbar";
import { MarqueeStrip } from "./marquee-strip";
import { StoreCatalog } from "./store-catalog";
import { PurchaseSheet, type SheetSelection } from "./urban/purchase-sheet";
import { CartDrawer } from "./urban/cart-drawer";

const noopSubscribe = () => () => {};

/**
 * Vitrine dos temas STREET e REFINED. Reaproveita a ficha de compra e a sacola do Urban
 * (as cores e fontes vêm dos tokens de cada tema em globals.css), então os três temas
 * enviam o pedido para o WhatsApp da loja do mesmo jeito. Quando separarem os temas por
 * cliente, este arquivo é o único ponto de ligação do Street/Refined.
 */
export function ClassicStorefront({
  store,
  initialProductId,
}: {
  store: StorePublic;
  /** Link de produto enviado no WhatsApp (?p=id): a loja abre já com o produto aberto. */
  initialProductId?: string;
}) {
  const theme = store.theme.toLowerCase();
  const [selected, setSelected] = useState<Product | null>(
    () => store.products.find((p) => p.active && p.id === initialProductId) ?? null
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const addLine = useCartStore((s) => s.addLine);
  const setStore = useCartStore((s) => s.setStore);

  const phone = whatsappDigits(store.whatsapp);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const closeSheet = useCallback(() => {
    setSelected(null);
    // Fechou o produto do link: tira o ?p= para não reabrir ao recarregar.
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const addToCart = useCallback(
    (item: SheetSelection) => {
      setStore(store.slug);
      addLine(
        {
          productId: item.product.id,
          productName: item.product.name,
          unitPrice: item.unitPrice,
          imageUrl: item.imageUrl,
          maskUrl: item.maskUrl,
          tintHex: item.tintHex,
          color: item.color ?? "",
          size: item.size ?? "",
        },
        item.quantity
      );
      closeSheet();
      // Espera a ficha sair: com o <dialog> aberto o resto da página é inerte e o aviso não seria lido.
      window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(`${item.quantity}× ${item.product.name}`), 400);
    },
    [addLine, closeSheet, setStore, store.slug]
  );

  return (
    <>
      <a
        href="#produtos"
        className="skip-link bg-store-accent px-4 py-3 text-sm font-bold text-store-accent-foreground"
      >
        Pular para os produtos
      </a>
      <StoreTopbar
        slug={store.slug}
        name={store.name}
        tagline={store.tagline}
        onOpenCart={() => {
          setToast(null);
          setCartOpen(true);
        }}
      />
      <main id="produtos" tabIndex={-1} className="flex flex-1 flex-col focus-visible:outline-none">
        <MarqueeStrip />
        <StoreCatalog products={store.products} onSelect={setSelected} />
      </main>

      <PurchaseSheet
        theme={theme}
        product={hydrated ? selected : null}
        whatsapp={phone}
        onClose={closeSheet}
        onAddToCart={addToCart}
      />
      <CartDrawer
        theme={theme}
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        products={store.products}
        whatsapp={phone}
      />

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex w-full max-w-[440px] items-center justify-between gap-3 rounded-xl border border-store-border bg-store-surface py-2 pl-4 pr-2 text-store-fg shadow-lg"
            >
              <p className="min-w-0 truncate text-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-store-muted">Na sacola · </span>
                {toast}
              </p>
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  setCartOpen(true);
                }}
                className="min-h-11 shrink-0 px-3 text-xs font-bold uppercase tracking-wider text-store-accent underline underline-offset-4"
              >
                Ver sacola
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
