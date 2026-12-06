"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { cn } from "cn";
import { resolveImageUrl } from "@/lib/api/env";
import {
  effectivePrice,
  formatBRL,
  hasPromo,
  isColorAvailable,
  isProductAvailable,
  isVariantAvailable,
} from "@/lib/catalog";
import { buildOrderMessage, buildWhatsAppUrl, productPageUrl } from "@/lib/whatsapp";
import { useCartStore } from "@/lib/store/cart-store";
import { TintedImage } from "@/components/store/tinted-image";
import type { Product } from "@/lib/api/types";

const MAX_QTY = 20;

interface PurchaseSheetProps {
  product: Product | null;
  /** Dígitos do WhatsApp configurado pela loja; null desabilita o envio. */
  whatsapp: string | null;
  onClose: () => void;
  onAddToCart: (item: SheetSelection) => void;
}

/** O que o cliente escolheu no sheet, pronto para entrar na sacola. */
export interface SheetSelection {
  product: Product;
  color: string | null;
  size: string | null;
  quantity: number;
  unitPrice: number;
  imageUrl: string | null;
  /** Preenchidos quando a cor é simulada (tingida sobre a foto principal). */
  maskUrl: string | null;
  tintHex: string | null;
}

export function PurchaseSheet({ product, whatsapp, onClose, onAddToCart }: PurchaseSheetProps) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {product && (
        <SheetBody
          key={product.id}
          product={product}
          whatsapp={whatsapp}
          onClose={onClose}
          onAddToCart={onAddToCart}
        />
      )}
    </AnimatePresence>,
    document.body
  );
}

function firstAvailableColor(product: Product): string | null {
  return product.colors.find((c) => isColorAvailable(product, c.name))?.name ?? null;
}

function SheetBody({
  product,
  whatsapp,
  onClose,
  onAddToCart,
}: {
  product: Product;
  whatsapp: string | null;
  onClose: () => void;
  onAddToCart: (item: SheetSelection) => void;
}) {
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sizesRef = useRef<HTMLDivElement>(null);

  const [color, setColor] = useState<string | null>(() => firstAvailableColor(product));
  const [size, setSize] = useState<string | null>(() =>
    product.sizes.length === 1 && isVariantAvailable(product, firstAvailableColor(product), product.sizes[0])
      ? product.sizes[0]
      : null
  );
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const activeColor = product.colors.find((c) => c.name === color) ?? null;
  const storeSlug = useCartStore((s) => s.storeSlug);
  const image = resolveImageUrl(activeColor?.imageUrl ?? product.imageUrl ?? product.images?.[0]);
  // Cor sem foto própria + recorte cadastrado = cor simulada sobre a foto principal.
  const maskUrl = product.imageUrl ? resolveImageUrl(product.maskUrl) : null;
  const tint = activeColor && !activeColor.imageUrl && maskUrl ? activeColor.hex : null;
  const unit = effectivePrice(product);
  const total = unit * qty;
  const needsSize = product.sizes.length > 0;
  const needsColor = product.colors.length > 0;
  const comboOk = isVariantAvailable(product, color, size);
  const available = isProductAvailable(product);

  // Foco, Esc, trava de rolagem e retorno do foco ao fechar.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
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
  }, [onClose]);

  function selectColor(name: string) {
    setColor(name);
    setError(null);
    if (size && !isVariantAvailable(product, name, size)) setSize(null);
  }

  function selectSize(value: string) {
    setSize(value);
    setError(null);
  }

  /** Valida a seleção; mostra o erro e devolve false se faltar algo. */
  function validate(): boolean {
    if (needsColor && !color) {
      setError("Escolha uma cor.");
      return false;
    }
    if (needsSize && !size) {
      setError("Escolha um tamanho para continuar.");
      sizesRef.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
      return false;
    }
    if (!comboOk) {
      setError("Essa combinação está indisponível.");
      return false;
    }
    return true;
  }

  function handleAddToCart() {
    if (!validate()) return;
    onAddToCart({ product, color, size, quantity: qty, unitPrice: unit, imageUrl: image, maskUrl: tint ? maskUrl : null, tintHex: tint });
  }

  function handleBuyNow() {
    if (!whatsapp || !validate()) return;
    const message = buildOrderMessage({
      productName: product.name,
      unitPrice: unit,
      color,
      size,
      quantity: qty,
      productUrl: storeSlug ? productPageUrl(storeSlug, product.id) : null,
      simulatedColor: !!tint,
    });
    window.open(buildWhatsAppUrl(whatsapp, message), "_blank", "noopener,noreferrer");
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  }

  const titleId = `sheet-title-${product.id}`;

  return (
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
        aria-labelledby={titleId}
        initial={reduceMotion ? { opacity: 0 } : { y: "100%" }}
        animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { y: "100%" }}
        transition={
          reduceMotion ? { duration: 0.15 } : { type: "spring", stiffness: 380, damping: 36, mass: 0.9 }
        }
        drag={reduceMotion ? false : "y"}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        dragListener={false}
        dragControls={dragControls}
        onDragEnd={onDragEnd}
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[92dvh] w-full max-w-[640px] flex-col rounded-t-[4px] bg-cream text-charcoal"
      >
        {/* Alça: arrastar para baixo fecha (mobile) */}
        <div
          onPointerDown={(e) => {
            if (reduceMotion || (e.target as HTMLElement).closest("button")) return;
            dragControls.start(e);
          }}
          style={{ touchAction: "none" }}
          className="flex shrink-0 items-center justify-between px-4 pt-2"
        >
          <span className="w-11" />
          <span className="h-1 w-10 rounded-full bg-line" aria-hidden="true" />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-11 w-11 items-center justify-center rounded-[2px] text-espresso transition-colors hover:bg-sand active:scale-95"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">
          <div className="grid grid-cols-[96px_1fr] gap-4 xs:grid-cols-[120px_1fr] sm:grid-cols-[160px_1fr] sm:gap-6">
            <div className="aspect-[3/4] overflow-hidden rounded-[4px] bg-sand">
              {image && maskUrl ? (
                <TintedImage
                  src={image}
                  maskSrc={maskUrl}
                  tint={tint}
                  alt={activeColor ? `${product.name} na cor ${activeColor.name}` : product.name}
                  className="h-full w-full"
                />
              ) : image ? (
                <motion.img
                  key={image}
                  src={image}
                  alt={activeColor ? `${product.name} na cor ${activeColor.name}` : product.name}
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted">
                {product.category}
              </p>
              <h2 id={titleId} className="mt-1 font-urban-display text-xl uppercase leading-tight text-espresso sm:text-2xl">
                {product.name}
              </h2>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-2 font-urban-mono">
                <span className={cn("text-[length:var(--text-price)] font-bold", hasPromo(product) ? "text-terracota" : "text-charcoal")}>
                  {formatBRL(unit)}
                </span>
                {hasPromo(product) && (
                  <span className="text-xs text-store-muted line-through">
                    <span className="sr-only">De </span>
                    {formatBRL(product.price)}
                  </span>
                )}
              </p>
              <p className="mt-2 line-clamp-4 text-[length:var(--text-body)] leading-relaxed text-charcoal/80">
                {product.description}
              </p>
            </div>
          </div>

          {needsColor && (
            <fieldset className="mt-6">
              <legend className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted">
                Cor — <span className="text-charcoal">{color ?? "escolha"}</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-1">
                {product.colors.map((c) => {
                  const disabled = !isColorAvailable(product, c.name);
                  const selected = c.name === color;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => selectColor(c.name)}
                      disabled={disabled}
                      aria-pressed={selected}
                      aria-label={disabled ? `${c.name}, indisponível` : c.name}
                      className="relative flex h-11 w-11 items-center justify-center rounded-full disabled:cursor-not-allowed"
                    >
                      <span
                        className={cn(
                          "absolute inset-1 rounded-full ring-2 transition-[box-shadow,transform] duration-300",
                          selected ? "scale-100 ring-espresso" : "scale-90 ring-transparent"
                        )}
                      />
                      <span
                        className={cn("h-7 w-7 rounded-full ring-1 ring-black/10", disabled && "opacity-40")}
                        style={{ backgroundColor: c.hex }}
                      />
                      {disabled && (
                        <span className="absolute h-[2px] w-8 rotate-45 bg-espresso/70" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {needsSize && (
            <fieldset className="mt-5">
              <legend className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted">
                Tamanho <span aria-hidden="true">*</span>
                <span className="sr-only">(obrigatório)</span>
              </legend>
              <div ref={sizesRef} className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const disabled = !isVariantAvailable(product, color, s);
                  const selected = s === size;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => selectSize(s)}
                      disabled={disabled}
                      aria-pressed={selected}
                      aria-label={disabled ? `${s}, indisponível nessa cor` : s}
                      className={cn(
                        "min-h-11 min-w-12 rounded-[2px] border px-3 font-urban-mono text-sm font-bold transition-colors active:scale-95",
                        selected
                          ? "border-espresso bg-espresso text-cream"
                          : "border-line bg-sand text-charcoal hover:border-espresso",
                        disabled && "cursor-not-allowed border-line bg-transparent text-store-muted line-through hover:border-line"
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <p
                id={`qty-${product.id}`}
                className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted"
              >
                Quantidade
              </p>
              <div
                role="group"
                aria-labelledby={`qty-${product.id}`}
                className="mt-2 inline-flex items-center border border-line"
              >
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  aria-label="Diminuir quantidade"
                  className="flex h-11 w-11 items-center justify-center text-espresso transition-colors hover:bg-sand active:scale-95 disabled:text-line"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <output aria-live="polite" className="w-10 text-center font-urban-mono text-base font-bold tabular-nums">
                  {qty}
                </output>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
                  disabled={qty >= MAX_QTY}
                  aria-label="Aumentar quantidade"
                  className="flex h-11 w-11 items-center justify-center text-espresso transition-colors hover:bg-sand active:scale-95 disabled:text-line"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="text-right">
              <p className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted">
                Total
              </p>
              <motion.p
                key={total}
                initial={reduceMotion ? false : { y: 6, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="mt-1 font-urban-mono text-2xl font-bold tabular-nums text-espresso"
              >
                {formatBRL(total)}
              </motion.p>
            </div>
          </div>
        </div>

        <div
          className="shrink-0 border-t border-line bg-cream px-4 pt-3 sm:px-6"
          style={{ paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" }}
        >
          {error && (
            <p role="alert" className="mb-2 text-sm font-semibold text-terracota">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!available}
              className="flex min-h-13 w-full items-center justify-center gap-3 rounded-[2px] bg-espresso px-6 py-4 font-urban-body text-sm font-extrabold uppercase tracking-[0.14em] text-cream transition-[transform,background-color] hover:bg-charcoal active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line disabled:text-store-muted"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {available ? "Adicionar à sacola" : "Esgotado"}
            </button>
            {whatsapp && available && (
              <button
                type="button"
                onClick={handleBuyNow}
                className="flex min-h-11 w-full items-center justify-center rounded-[2px] border border-espresso px-6 font-urban-body text-xs font-bold uppercase tracking-[0.14em] text-espresso transition-colors hover:bg-sand active:scale-[0.98]"
              >
                Comprar só este pelo WhatsApp
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
