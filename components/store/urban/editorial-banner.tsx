"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { cn } from "cn";
import { resolveImageUrl } from "@/lib/api/env";
import type { Banner } from "@/lib/api/types";

interface EditorialBannerProps {
  banner: Banner;
  /** Alterna o lado da foto para quebrar a repetição entre seções. */
  flipped: boolean;
}

export function EditorialBanner({ banner, flipped }: EditorialBannerProps) {
  const reduceMotion = useReducedMotion();
  const image = resolveImageUrl(banner.imageUrl);
  const href = banner.link || "#catalogo";
  const external = /^https?:\/\//.test(href);

  return (
    <section className="grid items-end md:grid-cols-12 md:gap-8">
      <div
        className={cn(
          "relative aspect-[4/5] overflow-hidden rounded-[4px] bg-sand md:col-span-7 md:aspect-[16/11]",
          flipped ? "md:col-start-6 md:row-start-1" : "md:col-start-1 md:row-start-1"
        )}
      >
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out hover:scale-[1.03]"
          />
        )}
      </div>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -80px 0px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "relative z-10 -mt-16 mr-6 bg-cream pt-5 pr-5 md:col-span-5 md:mt-0 md:mr-0 md:bg-transparent md:pb-6 md:pt-0 md:pr-0",
          flipped ? "md:col-start-1 md:row-start-1" : "md:col-start-8 md:row-start-1"
        )}
      >
        {banner.eyebrow && (
          <p className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.2em] text-terracota">
            {banner.eyebrow}
          </p>
        )}
        <h2 className="mt-2 break-words font-urban-display text-[clamp(2rem,1rem+4.5vw,4.5rem)] uppercase leading-[0.9] text-espresso [text-wrap:balance]">
          {banner.title}
        </h2>
        {banner.description && (
          <p className="mt-4 max-w-sm text-[length:var(--text-body)] leading-relaxed text-charcoal/80">
            {banner.description}
          </p>
        )}
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="group mt-5 inline-flex min-h-11 items-center gap-2 border-b-2 border-espresso font-urban-body text-sm font-bold uppercase tracking-wider text-espresso transition-colors hover:border-terracota hover:text-terracota"
        >
          {banner.ctaLabel || "Ver coleção"}
          {external && <span className="sr-only">(abre em nova aba)</span>}
          <ArrowUpRight
            className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </a>
      </motion.div>
    </section>
  );
}
