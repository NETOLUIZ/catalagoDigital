"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "cn";
import { resolveImageUrl } from "@/lib/api/env";
import {
  discountPercent,
  effectivePrice,
  formatBRL,
  hasPromo,
  isProductAvailable,
} from "@/lib/catalog";
import type { Product } from "@/lib/api/types";

const MAX_SWATCHES = 4;

/** `label` é o selo visual; `spoken` é o texto equivalente para leitores de tela. */
function badgeFor(product: Product): { label: string; spoken: string; tone: "accent" | "dark" } | null {
  if (!isProductAvailable(product)) return { label: "Esgotado", spoken: "Esgotado", tone: "dark" };
  if (hasPromo(product)) {
    const pct = discountPercent(product);
    return { label: `−${pct}%`, spoken: `${pct}% de desconto`, tone: "accent" };
  }
  if (product.isNew) return { label: "New drop", spoken: "Lançamento", tone: "accent" };
  return null;
}

interface ProductTileProps {
  product: Product;
  onBuy: (product: Product) => void;
}

export function ProductTile({ product, onBuy }: ProductTileProps) {
  const reduceMotion = useReducedMotion();
  const image = resolveImageUrl(product.imageUrl ?? product.colors[0]?.imageUrl ?? product.images?.[0]);
  const available = isProductAvailable(product);
  const badge = badgeFor(product);
  const promo = hasPromo(product);
  const extraColors = product.colors.length - MAX_SWATCHES;

  return (
    <motion.article
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="group flex min-w-0 flex-col"
    >
      {/* Atalho só para mouse e toque: quem usa teclado ou leitor de tela tem o botão "Comprar" abaixo. */}
      <div
        aria-hidden="true"
        onClick={() => onBuy(product)}
        className="relative block aspect-[3/4] w-full cursor-pointer overflow-hidden rounded-[4px] bg-sand"
      >
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn(
              "h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]",
              !available && "opacity-60 grayscale"
            )}
          />
        )}
        {badge && (
          <span
            className={cn(
              "absolute left-0 top-3 px-2 py-1 font-urban-mono text-[length:var(--text-tag)] font-bold uppercase tracking-[0.12em]",
              badge.tone === "accent" ? "bg-terracota text-cream" : "bg-charcoal text-cream"
            )}
          >
            {badge.label}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 pt-3">
        <div className="flex items-start justify-between gap-2">
          <p className="font-urban-mono text-xs uppercase tracking-[0.15em] text-store-muted">
            {product.category}
          </p>
          {product.colors.length > 0 && (
            <ul className="flex shrink-0 items-center gap-1" aria-label={`${product.colors.length} cores`}>
              {product.colors.slice(0, MAX_SWATCHES).map((color) => (
                <li
                  key={color.name}
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-line forced-color-adjust-none"
                  style={{ backgroundColor: color.hex }}
                >
                  <span className="sr-only">{color.name}</span>
                </li>
              ))}
              {extraColors > 0 && (
                <li className="font-urban-mono text-xs text-store-muted">+{extraColors}</li>
              )}
            </ul>
          )}
        </div>

        <h3 className="line-clamp-2 font-urban-body text-[length:var(--text-product)] font-semibold leading-snug text-charcoal">
          {product.name}
        </h3>

        {badge && <p className="sr-only">{badge.spoken}</p>}

        <p className="flex flex-wrap items-baseline gap-x-2 font-urban-mono">
          <span
            className={cn(
              "text-[length:var(--text-price)] font-bold leading-none tracking-tight",
              promo ? "text-terracota" : "text-charcoal"
            )}
          >
            {formatBRL(effectivePrice(product))}
          </span>
          {promo && (
            <span className="text-xs text-store-muted line-through">
              <span className="sr-only">De </span>
              {formatBRL(product.price)}
            </span>
          )}
        </p>

        <button
          type="button"
          onClick={() => onBuy(product)}
          disabled={!available}
          aria-label={available ? `Comprar ${product.name}` : `${product.name} esgotado`}
          className="mt-auto flex min-h-11 w-full scroll-mt-40 items-center justify-between rounded-[2px] bg-espresso px-3 font-urban-body text-xs font-bold uppercase tracking-[0.14em] text-cream transition-[transform,background-color] hover:bg-charcoal active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-line disabled:text-store-muted md:text-[0.8125rem]"
        >
          {available ? "Comprar" : "Esgotado"}
          <span aria-hidden="true" className="font-urban-mono transition-transform motion-safe:group-hover:translate-x-0.5">
            →
          </span>
        </button>
      </div>
    </motion.article>
  );
}
