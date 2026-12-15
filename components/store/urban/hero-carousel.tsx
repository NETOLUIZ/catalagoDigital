"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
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
  /** Pausa temporária: mouse ou foco dentro do carrossel. */
  const [paused, setPaused] = useState(false);
  /** Pausa escolhida pelo usuário no botão (WCAG 2.2.2: conteúdo que se move sozinho precisa de controle). */
  const [stopped, setStopped] = useState(false);
  const count = banners.length;

  const go = useCallback(
    (step: number) => setSlide(([i]) => [(i + step + count) % count, step]),
    [count]
  );

  useEffect(() => {
    if (count < 2 || paused || stopped || reduceMotion) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") go(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count, paused, stopped, reduceMotion, go]);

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

  const autoRotating = count > 1 && !paused && !stopped && !reduceMotion;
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
      // Com rotação automática o leitor de tela não deve narrar cada troca; com troca manual, sim.
      aria-live={autoRotating ? "off" : "polite"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative h-[480px] overflow-hidden bg-espresso text-cream [--focus-ring:var(--color-cream)] md:h-[460px] lg:h-[540px]"
    >
      <h1 className="sr-only">{storeName}</h1>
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
          className="absolute inset-0 touch-pan-y"
        >
          {/* Foto ocupa o banner inteiro */}
          <div className="absolute inset-0 overflow-hidden bg-sand">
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

          {/* Degradê só atrás do texto: embaixo no celular, à esquerda no desktop */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-espresso/90 via-espresso/35 via-45% to-transparent to-70% md:bg-linear-to-r md:from-espresso/85 md:via-espresso/40 md:via-35% md:to-transparent md:to-60%"
          />

          <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col p-5 pb-16 md:inset-y-0 md:right-auto md:w-[min(560px,55%)] md:justify-end md:p-8 md:pb-16 lg:p-12 lg:pb-20">
            {banner.eyebrow && (
              <p className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.2em] text-cream/85">
                {banner.eyebrow}
              </p>
            )}
            <h2 className="mt-2 break-words font-urban-display text-[length:var(--text-hero)] uppercase leading-[0.92] [text-shadow:0_1px_12px_rgb(0_0_0/0.25)] [text-wrap:balance] max-md:text-[clamp(1.75rem,8vw,2.5rem)]">
              {banner.title}
            </h2>
            {banner.description && (
              <p className="mt-3 line-clamp-2 max-w-sm text-[length:var(--text-body)] text-cream/90 md:line-clamp-3">
                {banner.description}
              </p>
            )}
            <a
              href={href}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group mt-5 inline-flex min-h-11 w-fit items-center gap-3 bg-cream px-5 font-urban-body text-sm font-bold uppercase tracking-wider text-espresso transition-transform active:scale-[0.97]"
            >
              {banner.ctaLabel || "Explorar coleção"}
              {external && <span className="sr-only">(abre em nova aba)</span>}
              <ArrowUpRight
                className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </motion.div>
      </AnimatePresence>

      {count > 1 && (
        <div className="absolute bottom-0 right-0 z-20 flex items-center gap-2 bg-cream px-3 py-2 text-espresso [--focus-ring:var(--color-espresso)] md:gap-4 md:px-4">
          {!reduceMotion && (
            <button
              type="button"
              onClick={() => setStopped((value) => !value)}
              aria-label={stopped ? "Retomar rotação automática dos banners" : "Pausar rotação automática dos banners"}
              className="flex h-11 w-11 items-center justify-center transition-colors hover:bg-sand active:scale-95"
            >
              {stopped ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}
          <span className="font-urban-mono text-xs tabular-nums" aria-hidden="true">
            {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
          <div className="flex items-center" role="group" aria-label="Escolher banner">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                aria-current={i === index ? "true" : undefined}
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
