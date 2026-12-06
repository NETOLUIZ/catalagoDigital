"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "cn";
import { resolveImageUrl } from "@/lib/api/env";
import type { Banner } from "@/lib/api/types";

const AUTOPLAY_MS = 6000;

interface HeroCarouselProps {
  banners: Banner[];
  storeName: string;
  tagline: string;
}

export function HeroCarousel({ banners, storeName, tagline }: HeroCarouselProps) {
  const reduceMotion = useReducedMotion();
  const [[index, direction], setSlide] = useState<[number, number]>([0, 0]);
  const [paused, setPaused] = useState(false);
  const count = banners.length;

  const go = useCallback(
    (step: number) => setSlide(([i]) => [(i + step + count) % count, step]),
    [count]
  );

  useEffect(() => {
    if (count < 2 || paused || reduceMotion) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") go(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count, paused, reduceMotion, go]);

  // Sem banners cadastrados: abertura tipográfica com os dados da loja, sem imagem inventada.
  if (count === 0) {
    return (
      <section
        aria-label="Abertura"
        className="flex h-[340px] flex-col justify-end bg-espresso px-4 pb-8 text-cream md:px-8 lg:h-[480px] lg:px-12 lg:pb-14"
      >
        <h1 className="max-w-[14ch] break-words font-urban-display text-[length:var(--text-hero)] uppercase leading-[0.95]">
          {storeName}
        </h1>
        {tagline && (
          <p className="mt-4 max-w-md text-[length:var(--text-body)] text-cream/80">{tagline}</p>
        )}
      </section>
    );
  }

  const banner = banners[index];
  const image = resolveImageUrl(banner.imageUrl);
  const href = banner.link || "#catalogo";
  const external = /^https?:\/\//.test(href);

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -60) go(1);
    else if (info.offset.x > 60) go(-1);
  }

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Novidades"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative h-[340px] overflow-hidden bg-espresso text-cream md:h-[420px] lg:h-[480px]"
    >
      <AnimatePresence initial={false} custom={direction} mode="popLayout">
        <motion.div
          key={banner.id}
          custom={direction}
          variants={{
            enter: (d: number) => (reduceMotion ? { opacity: 0 } : { x: d >= 0 ? "100%" : "-100%" }),
            center: { x: 0, opacity: 1 },
            exit: (d: number) => (reduceMotion ? { opacity: 0 } : { x: d >= 0 ? "-30%" : "30%" }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          drag={count > 1 ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.15}
          onDragEnd={onDragEnd}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} de ${count}: ${banner.title}`}
          className="absolute inset-0 grid touch-pan-y grid-rows-[100%] md:grid-cols-[5fr_7fr]"
        >
          {/* Painel de texto: no mobile sobrepõe a foto; no desktop é a coluna esquerda */}
          <div className="relative z-10 flex flex-col justify-end self-end bg-espresso p-5 pr-8 max-md:mr-10 max-md:pb-14 md:h-full md:self-stretch md:p-8 lg:p-12">
            {banner.eyebrow && (
              <p className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.2em] text-cream/75">
                {banner.eyebrow}
              </p>
            )}
            <h2 className="mt-2 break-words font-urban-display text-[length:var(--text-hero)] uppercase leading-[0.92] [text-wrap:balance] max-md:text-[clamp(1.75rem,7vw,2.25rem)]">
              {banner.title}
            </h2>
            {banner.description && (
              <p className="mt-3 line-clamp-2 max-w-sm text-[length:var(--text-body)] text-cream/85 md:line-clamp-3">
                {banner.description}
              </p>
            )}
            <a
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group mt-5 inline-flex min-h-11 w-fit items-center gap-3 bg-cream px-5 font-urban-body text-sm font-bold uppercase tracking-wider text-espresso transition-transform active:scale-[0.97]"
            >
              {banner.ctaLabel || "Explorar coleção"}
              <ArrowUpRight
                className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>

          <div className="absolute inset-0 overflow-hidden bg-sand md:relative md:inset-auto">
            {image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt=""
                draggable={false}
                fetchPriority={index === 0 ? "high" : "auto"}
                className="absolute inset-0 h-full w-full select-none object-cover"
              />
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {count > 1 && (
        <div className="absolute bottom-0 right-0 z-20 flex items-center gap-3 bg-cream px-3 py-2 text-espresso md:gap-4 md:px-4">
          <span className="font-urban-mono text-[11px] tabular-nums" aria-hidden="true">
            {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <div className="flex items-center" role="tablist" aria-label="Escolher banner">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Banner ${i + 1}: ${b.title}`}
                onClick={() => setSlide([i, i > index ? 1 : -1])}
                className="flex h-11 w-7 items-center justify-center"
              >
                <span
                  className={cn(
                    "h-[3px] w-5 transition-colors duration-300",
                    i === index ? "bg-terracota" : "bg-line"
                  )}
                />
              </button>
            ))}
          </div>
          <div className="hidden items-center md:flex">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Banner anterior"
              className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-sand active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Próximo banner"
              className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-sand active:scale-95"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
