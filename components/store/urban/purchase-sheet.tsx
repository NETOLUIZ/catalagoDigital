"use client";

import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion, type PanInfo } from "framer-motion";
import { CircleAlert, Minus, Plus, ShoppingBag, X } from "lucide-react";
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
import { ModalDialog } from "./modal-dialog";
import type { Product } from "@/lib/api/types";

const MAX_QTY = 20;

interface PurchaseSheetProps {
  product: Product | null;
  /** Dígitos do WhatsApp configurado pela loja; null desabilita o envio. */
  whatsapp: string | null;
  onClose: () => void;
  onAddToCart: (item: SheetSelection) => void;
  /** Tema da loja; padrão urban. */
  theme?: string;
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

export function PurchaseSheet({ product, whatsapp, onClose, onAddToCart, theme }: PurchaseSheetProps) {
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
          theme={theme}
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
  theme,
}: {
  product: Product;
  whatsapp: string | null;
  onClose: () => void;
  onAddToCart: (item: SheetSelection) => void;
  theme?: string;
}) {
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const uid = useId();
  const colorsRef = useRef<HTMLDivElement>(null);
  const sizesRef = useRef<HTMLDivElement>(null);

  const [color, setColor] = useState<string | null>(() => firstAvailableColor(product));
  const [size, setSize] = useState<string | null>(() =>
    product.sizes.length === 1 && isVariantAvailable(product, firstAvailableColor(product), product.sizes[0])
      ? product.sizes[0]
      : null
  );
  const [qty, setQty] = useState(1);
  /** Qual campo falhou na validação: o erro fica ligado a ele por aria-describedby. */
  const [error, setError] = useState<{ field: "color" | "size" | "combo"; message: string } | null>(null);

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
      setError({ field: "color", message: "Escolha uma cor." });
      colorsRef.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
      return false;
    }
    if (needsSize && !size) {
      setError({ field: "size", message: "Escolha um tamanho para continuar." });
      sizesRef.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
      return false;
    }
    if (!comboOk) {
      setError({ field: "combo", message: "Essa combinação está indisponível." });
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
      originalPrice: hasPromo(product) ? product.price : null,
      description: product.description,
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
  const errorId = `${uid}-erro`;

  return (
    <ModalDialog onClose={onClose} labelledBy={titleId} theme={theme}>
      <motion.div
        aria-hidden="true"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 bg-black/60"
      />

      <motion.div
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
              <p className="mt-2 text-[length:var(--text-body)] leading-relaxed text-pretty text-charcoal/80">
                {product.description}
              </p>
            </div>
          </div>

          {needsColor && (
            <fieldset className="mt-6">
              <legend className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted">
                Cor — <span className="text-charcoal">{color ?? "escolha"}</span>
              </legend>
              <div ref={colorsRef} className="mt-2 flex flex-wrap gap-1">
                {product.colors.map((c, i) => {
                  const disabled = !isColorAvailable(product, c.name);
                  const selected = c.name === color;
                  const id = `${uid}-cor-${i}`;
                  return (
                    <div key={c.name} className="relative">
                      <input
                        id={id}
                        type="radio"
                        name={`${uid}-cor`}
                        value={c.name}
                        checked={selected}
                        disabled={disabled}
                        onChange={() => selectColor(c.name)}
                        aria-describedby={error?.field === "color" ? errorId : undefined}
                        className="peer sr-only"
                      />
                      <label
                        htmlFor={id}
                        className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full peer-disabled:cursor-not-allowed peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-espresso"
                      >
                        <span className="sr-only">
                          {c.name}
                          {disabled ? ", indisponível" : ""}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute inset-1 rounded-full border-2 transition-[border-color,transform] duration-300",
                            selected ? "scale-100 border-espresso" : "scale-90 border-transparent"
                          )}
                        />
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-7 w-7 rounded-full border border-black/20 forced-color-adjust-none",
                            disabled && "opacity-40"
                          )}
                          style={{ backgroundColor: c.hex }}
                        />
                        {disabled && (
                          <span
                            className="absolute h-[2px] w-8 rotate-45 bg-espresso/70 forced-color-adjust-none"
                            aria-hidden="true"
                          />
                        )}
                      </label>
                    </div>
                  );
                })}
              </div>
            </fieldset>
          )}

          {needsSize && (
            <fieldset className="mt-5">
              <legend className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted">
                Tamanho <span aria-hidden="true">*</span>
              </legend>
              <div ref={sizesRef} className="mt-2 flex flex-wrap gap-2">
                {product.sizes.map((s, i) => {
                  const disabled = !isVariantAvailable(product, color, s);
                  const selected = s === size;
                  const id = `${uid}-tam-${i}`;
                  return (
                    <div key={s} className="relative">
                      <input
                        id={id}
                        type="radio"
                        name={`${uid}-tam`}
                        value={s}
                        checked={selected}
                        disabled={disabled}
                        required
                        onChange={() => selectSize(s)}
                        aria-describedby={error?.field === "size" ? errorId : undefined}
                        className="peer sr-only"
                      />
                      <label
                        htmlFor={id}
                        className={cn(
                          "flex min-h-11 min-w-12 cursor-pointer items-center justify-center rounded-[2px] border-2 px-3 font-urban-mono text-sm font-bold transition-colors active:scale-95 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-espresso peer-disabled:cursor-not-allowed",
                          selected
                            ? "border-espresso bg-espresso text-cream"
                            : "border-warm bg-sand text-charcoal hover:border-espresso",
                          disabled && "border-line bg-transparent text-store-muted line-through hover:border-line"
                        )}
                      >
                        {s}
                        {disabled && <span className="sr-only">, indisponível nessa cor</span>}
                      </label>
                    </div>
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
                className="mt-2 inline-flex items-center border border-warm"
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
                <output className="w-10 text-center font-urban-mono text-base font-bold tabular-nums">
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
            <p
              id={errorId}
              role="alert"
              className="mb-2 flex items-start gap-2 text-sm font-semibold text-terracota"
            >
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error.message}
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
    </ModalDialog>
  );
}
