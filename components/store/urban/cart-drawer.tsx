"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { cn } from "cn";
import { formatBRL, isVariantAvailable } from "@/lib/catalog";
import { buildCartMessage, buildWhatsAppUrl, productPageUrl } from "@/lib/whatsapp";
import { cartTotal, useCartStore, type CartLine } from "@/lib/store/cart-store";
import { TintedImage } from "@/components/store/tinted-image";
import type { Product } from "@/lib/api/types";

const MAX_QTY = 20;

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  /** Dígitos do WhatsApp da loja; null bloqueia a finalização. */
  whatsapp: string | null;
}

/** Linha ainda pode ser pedida? (produto ativo e combinação com estoque, conforme o catálogo atual) */
function lineAvailable(line: CartLine, products: Product[]): boolean {
  const product = products.find((p) => p.id === line.productId);
  if (!product || !product.active) return false;
  return isVariantAvailable(product, line.color || null, line.size || null);
}

export function CartDrawer({ open, onClose, products, whatsapp }: CartDrawerProps) {
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const lines = useCartStore((s) => s.lines);
  const customerName = useCartStore((s) => s.customerName);
  const note = useCartStore((s) => s.note);
  const storeSlug = useCartStore((s) => s.storeSlug);
  const { incrementLine, decrementLine, removeLine, setCustomerName, setNote, clear } =
    useCartStore.getState();
  const [sent, setSent] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSent(false);
  }

  const unavailable = lines.filter((l) => !lineAvailable(l, products));
  const total = cartTotal(lines);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const canCheckout = !!whatsapp && lines.length > 0 && unavailable.length === 0;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input, textarea, a[href]'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, onClose]);

  function checkout() {
    if (!whatsapp || !canCheckout) return;
    const message = buildCartMessage({
      customerName,
      note,
      items: lines.map((l) => ({
        productName: l.productName,
        unitPrice: l.unitPrice,
        color: l.color || null,
        size: l.size || null,
        quantity: l.qty,
        productUrl: storeSlug ? productPageUrl(storeSlug, l.productId) : null,
        simulatedColor: !!l.tintHex,
      })),
    });
    window.open(buildWhatsAppUrl(whatsapp, message), "_blank", "noopener,noreferrer");
    setSent(true);
  }

  if (typeof document === "undefined") return null;

  const label =
    "font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted";
  const field =
    "mt-1 w-full rounded-[2px] border border-line bg-cream px-3 py-2.5 font-urban-body text-base text-charcoal placeholder:text-store-muted focus:border-espresso focus:outline-none";

  return createPortal(
    <AnimatePresence>
      {open && (
        <div data-theme="urban" className="fixed inset-0 z-50 font-urban-body">
          <motion.div
            aria-hidden="true"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-charcoal/50"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sacola-titulo"
            initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
            animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
            transition={
              reduceMotion ? { duration: 0.15 } : { type: "spring", stiffness: 380, damping: 40 }
            }
            className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-cream text-charcoal"
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4 lg:h-20 lg:px-6">
              <h2 id="sacola-titulo" className="font-urban-display text-xl uppercase text-espresso">
                Sacola{" "}
                <span className="font-urban-mono text-sm font-normal text-store-muted">({count})</span>
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Fechar sacola"
                className="flex h-11 w-11 items-center justify-center rounded-[2px] text-espresso transition-colors hover:bg-sand active:scale-95"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <ShoppingBag className="h-10 w-10 text-warm" aria-hidden="true" />
                <p className="font-urban-display text-[length:var(--text-section)] uppercase text-espresso">
                  Sacola vazia
                </p>
                <p className="text-sm text-store-muted">
                  Escolha as peças, cor e tamanho. Depois envie tudo de uma vez pelo WhatsApp.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 min-h-11 rounded-[2px] bg-espresso px-6 text-sm font-bold uppercase tracking-wider text-cream active:scale-95"
                >
                  Ver peças
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto overscroll-contain px-4 lg:px-6">
                  <ul>
                    <AnimatePresence initial={false}>
                      {lines.map((line) => {
                        const ok = lineAvailable(line, products);
                        const key = `${line.productId}|${line.color}|${line.size}`;
                        const variant = [line.color, line.size].filter(Boolean).join(" · ");
                        return (
                          <motion.li
                            key={key}
                            layout={!reduceMotion}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="grid grid-cols-[72px_1fr] gap-3 border-b border-line py-4"
                          >
                            <div className="aspect-[3/4] overflow-hidden rounded-[4px] bg-sand">
                              {line.imageUrl && (
                                <TintedImage
                                  src={line.imageUrl}
                                  maskSrc={line.maskUrl}
                                  tint={line.tintHex}
                                  alt=""
                                  className={cn("h-full w-full", !ok && "opacity-50 grayscale")}
                                />
                              )}
                            </div>
                            <div className="flex min-w-0 flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <p className="line-clamp-2 text-sm font-semibold leading-snug">
                                  {line.productName}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => removeLine(line.productId, line.size, line.color)}
                                  aria-label={`Remover ${line.productName} ${variant}`}
                                  className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center text-store-muted transition-colors hover:text-terracota"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                              {variant && <p className={cn(label, "mt-0.5")}>{variant}</p>}
                              {!ok && (
                                <p className="mt-1 text-xs font-semibold text-terracota">
                                  Indisponível — remova para finalizar
                                </p>
                              )}
                              <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                                <div className="inline-flex items-center border border-line">
                                  <button
                                    type="button"
                                    onClick={() => decrementLine(line.productId, line.size, line.color)}
                                    aria-label={line.qty === 1 ? `Remover ${line.productName}` : "Diminuir quantidade"}
                                    className="flex h-10 w-10 items-center justify-center text-espresso hover:bg-sand active:scale-95"
                                  >
                                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <span className="w-7 text-center font-urban-mono text-sm font-bold tabular-nums">
                                    {line.qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => incrementLine(line.productId, line.size, line.color)}
                                    disabled={line.qty >= MAX_QTY || !ok}
                                    aria-label="Aumentar quantidade"
                                    className="flex h-10 w-10 items-center justify-center text-espresso hover:bg-sand active:scale-95 disabled:text-line"
                                  >
                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                                <p className="font-urban-mono text-base font-bold tabular-nums">
                                  {formatBRL(line.unitPrice * line.qty)}
                                </p>
                              </div>
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>

                  <div className="flex flex-col gap-4 py-5">
                    <label className="block">
                      <span className={label}>Seu nome (opcional)</span>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        autoComplete="name"
                        maxLength={80}
                        className={field}
                      />
                    </label>
                    <label className="block">
                      <span className={label}>Observação (opcional)</span>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={2}
                        maxLength={300}
                        placeholder="Ex.: retirar na loja, entregar após as 18h…"
                        className={cn(field, "resize-none")}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={clear}
                      className="min-h-11 self-start text-xs font-bold uppercase tracking-wider text-store-muted underline underline-offset-4 hover:text-terracota"
                    >
                      Esvaziar sacola
                    </button>
                  </div>
                </div>

                <div
                  className="shrink-0 border-t border-line bg-cream px-4 pt-3 lg:px-6"
                  style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
                >
                  <div className="mb-3 flex items-baseline justify-between">
                    <span className={label}>Total</span>
                    <motion.span
                      key={total}
                      initial={reduceMotion ? false : { y: 6, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="font-urban-mono text-2xl font-bold tabular-nums text-espresso"
                    >
                      {formatBRL(total)}
                    </motion.span>
                  </div>
                  {unavailable.length > 0 && (
                    <p role="alert" className="mb-2 text-sm font-semibold text-terracota">
                      Remova os itens indisponíveis para finalizar.
                    </p>
                  )}
                  {!whatsapp && (
                    <p role="status" className="mb-2 text-sm text-store-muted">
                      A loja ainda não configurou o WhatsApp para pedidos.
                    </p>
                  )}
                  {sent && (
                    <p role="status" className="mb-2 text-sm text-charcoal">
                      Pedido aberto no WhatsApp. Já enviou?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          clear();
                          onClose();
                        }}
                        className="font-bold text-espresso underline underline-offset-4"
                      >
                        Esvaziar sacola
                      </button>
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={checkout}
                    disabled={!canCheckout}
                    className="flex min-h-13 w-full items-center justify-center rounded-[2px] bg-espresso px-6 py-4 text-sm font-extrabold uppercase tracking-[0.14em] text-cream transition-[transform,background-color] hover:bg-charcoal active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line disabled:text-store-muted"
                  >
                    Finalizar pelo WhatsApp
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
