"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Package, Shirt, X } from "lucide-react";
import { cn } from "cn";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { resolveImageUrl } from "@/lib/api/env";
import { readableTextColor } from "@/lib/color";
import { useCartStore } from "@/lib/store/cart-store";
import type { Product, StoreTheme } from "@/lib/api/types";

const KIND_ICON = {
  SHIRT: Shirt,
  PANTS: Package,
  CAP: Package,
  GENERIC: Package,
} as const;

interface ProductModalProps {
  product: Product | null;
  theme: StoreTheme;
  onClose: () => void;
}

export function ProductModal({ product, theme, onClose }: ProductModalProps) {
  const reduceMotion = useReducedMotion();
  const addLine = useCartStore((state) => state.addLine);
  const [colorIndex, setColorIndex] = useState(0);
  const [sizes, setSizes] = useState<Set<string>>(new Set());
  const [sizeError, setSizeError] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [lastProductId, setLastProductId] = useState<string | null>(null);
  const firstCheckboxRef = useRef<HTMLInputElement>(null);

  if (product && product.id !== lastProductId) {
    setLastProductId(product.id);
    setColorIndex(0);
    setSizes(new Set());
    setSizeError(false);
  }

  const Icon = product ? KIND_ICON[product.kind] : Package;
  const activeColor = product?.colors[colorIndex];
  const image = product ? resolveImageUrl(activeColor?.imageUrl ?? product.imageUrl) : null;
  const price = product
    ? product.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    : "";

  function toggleSize(size: string) {
    setSizes((prev) => {
      const next = new Set(prev);
      if (next.has(size)) next.delete(size);
      else next.add(size);
      return next;
    });
    setSizeError(false);
  }

  function handleColorSelect(index: number) {
    setColorIndex(index);
    setPulseKey((key) => key + 1);
  }

  function handleSubmit() {
    if (!product || !activeColor) return;
    if (sizes.size === 0) {
      setSizeError(true);
      firstCheckboxRef.current?.focus();
      return;
    }
    for (const size of sizes) {
      addLine({
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        imageUrl: image,
        size,
        color: activeColor.name,
      });
    }
    onClose();
  }

  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        data-theme={theme.toLowerCase()}
        className="max-w-md overflow-hidden rounded-2xl border-none bg-store-surface p-0 text-store-fg ring-0 sm:max-w-md"
      >
        {product && activeColor && (
          <>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-store-bg/80 text-store-fg shadow-md"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div
              className="relative flex aspect-square items-center justify-center overflow-hidden"
              style={{ backgroundColor: image ? undefined : activeColor.hex }}
            >
              {image ? (
                <motion.img
                  key={image}
                  src={image}
                  alt={`${product.name} na cor ${activeColor.name}`}
                  className="h-full w-full object-cover"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.25 }}
                />
              ) : (
                <motion.div
                  key={pulseKey}
                  initial={reduceMotion ? false : { scale: 0.85 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 12 }}
                >
                  <Icon
                    className="h-24 w-24"
                    style={{ color: readableTextColor(activeColor.hex) }}
                    aria-hidden="true"
                  />
                </motion.div>
              )}

              {!reduceMotion && (
                <AnimatePresence>
                  <motion.span
                    key={pulseKey}
                    className="pointer-events-none absolute rounded-full border-2 border-store-accent"
                    initial={{ width: 40, height: 40, opacity: 0.6 }}
                    animate={{ width: 220, height: 220, opacity: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                  />
                </AnimatePresence>
              )}
            </div>

            <div className="flex flex-col gap-4 p-5">
              <div>
                <DialogTitle className="font-store-display text-xl text-store-fg">
                  {product.name}
                </DialogTitle>
                <DialogDescription className="mt-1 text-store-muted">
                  {product.description}
                </DialogDescription>
                <p className="mt-2 font-store-display text-lg text-store-fg">{price}</p>
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-medium text-store-fg">
                  Cor: {activeColor.name}
                </legend>
                <div className="flex flex-wrap gap-3">
                  {product.colors.map((color, index) => (
                    <button
                      key={color.name}
                      type="button"
                      aria-label={color.name}
                      aria-pressed={index === colorIndex}
                      onClick={() => handleColorSelect(index)}
                      className={cn(
                        "flex h-11 w-11 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-store-surface transition-shadow",
                        index === colorIndex ? "ring-store-accent" : "ring-transparent"
                      )}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-black/10"
                        style={{ backgroundColor: color.hex }}
                      />
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-medium text-store-fg">Tamanho</legend>
                <div className="flex flex-wrap gap-3">
                  {product.sizes.map((size, index) => {
                    const checked = sizes.has(size);
                    return (
                      <label
                        key={size}
                        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-1 text-sm text-store-fg"
                      >
                        <input
                          ref={index === 0 ? firstCheckboxRef : undefined}
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSize(size)}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 border-store-border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-store-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-store-surface",
                            checked && "border-store-accent bg-store-accent"
                          )}
                        >
                          {checked && (
                            <Check className="h-3.5 w-3.5 text-store-accent-foreground" />
                          )}
                        </span>
                        {size}
                      </label>
                    );
                  })}
                </div>
                {sizeError && (
                  <p role="alert" className="text-sm font-medium text-store-danger">
                    Escolha pelo menos um tamanho.
                  </p>
                )}
              </fieldset>

              <button
                type="button"
                onClick={handleSubmit}
                className="min-h-11 rounded-full bg-store-accent px-6 py-3 font-store-display text-store-accent-foreground shadow-lg shadow-black/20"
              >
                Adicionar ao pedido
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
