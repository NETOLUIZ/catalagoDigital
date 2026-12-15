"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Package, Shirt } from "lucide-react";
import { cn } from "cn";
import { resolveImageUrl } from "@/lib/api/env";
import { readableTextColor } from "@/lib/color";
import { effectivePrice, formatBRL, hasPromo, isProductAvailable } from "@/lib/catalog";
import type { Product } from "@/lib/api/types";

const KIND_ICON = {
  SHIRT: Shirt,
  PANTS: Package,
  CAP: Package,
  GENERIC: Package,
} as const;

interface ProductCardProps {
  product: Product;
  index: number;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, index, onSelect }: ProductCardProps) {
  const reduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [colorIndex, setColorIndex] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!hovered || reduceMotion || product.colors.length < 2) return;
    const id = setInterval(() => {
      setColorIndex((i) => (i + 1) % product.colors.length);
    }, 650);
    return () => clearInterval(id);
  }, [hovered, reduceMotion, product.colors.length]);

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    if (reduceMotion) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setTilt({ x: (py - 0.5) * -10, y: (px - 0.5) * 10 });
  }

  function handleMouseLeave() {
    setHovered(false);
    setColorIndex(0);
    setTilt({ x: 0, y: 0 });
  }

  const activeColor = product.colors[colorIndex] ?? product.colors[0];
  const image = resolveImageUrl(activeColor?.imageUrl ?? product.imageUrl);
  const Icon = KIND_ICON[product.kind];
  const promo = hasPromo(product);
  const soldOut = !product.active || !isProductAvailable(product);

  return (
    <motion.div
      ref={cardRef}
      initial={reduceMotion ? undefined : { opacity: 0, y: 16 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.4) }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transformPerspective: 600,
        rotateX: reduceMotion ? 0 : tilt.x,
        rotateY: reduceMotion ? 0 : tilt.y,
      }}
      className={cn(
        "group relative flex flex-col gap-2 rounded-xl border border-store-border bg-store-surface p-3",
        !soldOut &&
          "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-store-accent",
        soldOut && "opacity-70"
      )}
    >
      {hovered && !reduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl opacity-60"
          style={{
            background: `radial-gradient(180px circle at ${50 + tilt.y * 3}% ${
              50 - tilt.x * 3
            }%, color-mix(in oklch, var(--store-accent), transparent 70%), transparent 70%)`,
          }}
        />
      )}

      <div
        className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg"
        style={{ backgroundColor: image ? undefined : activeColor?.hex }}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- host do uploads é dinâmico (NEXT_PUBLIC_API_URL por ambiente)
          <img
            src={image}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <Icon
            className="h-12 w-12"
            style={{ color: readableTextColor(activeColor?.hex) }}
            aria-hidden="true"
          />
        )}
        {soldOut && (
          <span className="absolute left-2 top-2 rounded-full bg-store-bg/90 px-2 py-1 text-xs font-bold text-store-fg">
            Esgotado
          </span>
        )}
      </div>

      <h3 className="font-store-display text-base leading-tight">
        {!soldOut ? (
          // Botão real dentro do título; o ::after estica a área clicável para o cartão inteiro.
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
          >
            {product.name}
            <span className="sr-only">, ver detalhes</span>
          </button>
        ) : (
          product.name
        )}
      </h3>
      <p className="font-store-body text-sm text-store-muted">
        {promo && (
          <>
            <span className="sr-only">De </span>
            <s className="mr-1.5">{formatBRL(product.price)}</s>
            <span className="sr-only"> por </span>
          </>
        )}
        <span className={promo ? "font-bold text-store-accent" : undefined}>{formatBRL(effectivePrice(product))}</span>
      </p>
    </motion.div>
  );
}
