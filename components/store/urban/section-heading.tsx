"use client";

import { motion, useReducedMotion } from "framer-motion";

interface SectionHeadingProps {
  id?: string;
  index: string;
  title: string;
  meta?: string;
}

/** Título editorial: numeração em Space Mono, título oversized entrando de baixo para cima. */
export function SectionHeading({ id, index, title, meta }: SectionHeadingProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex items-end justify-between gap-4 border-b border-espresso pb-3">
      <div className="min-w-0">
        <p className="font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.2em] text-terracota">
          {index}
        </p>
        <div className="overflow-hidden">
          <motion.h2
            id={id}
            // Alvo do link "Pular para o catálogo": recebe foco por código, sem entrar na ordem do Tab.
            tabIndex={id ? -1 : undefined}
            initial={reduceMotion ? false : { y: "100%" }}
            whileInView={{ y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="font-urban-display text-[length:var(--text-section)] uppercase leading-none text-espresso focus-visible:outline-offset-[-3px]"
          >
            {title}
          </motion.h2>
        </div>
      </div>
      {meta && (
        <p className="shrink-0 font-urban-mono text-[length:var(--text-tag)] uppercase tracking-[0.15em] text-store-muted">
          {meta}
        </p>
      )}
    </div>
  );
}
