"use client";

import { motion, useReducedMotion } from "framer-motion";

const MESSAGE = "Escolha a cor, escolha o tamanho, peça pelo WhatsApp";

export function MarqueeStrip() {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return (
      <div className="border-b border-store-border bg-store-accent/10 px-4 py-2 text-center text-sm font-medium text-store-fg">
        {MESSAGE}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden border-b border-store-border bg-store-accent/10 py-2">
      <p className="sr-only">{MESSAGE}</p>
      <motion.div
        aria-hidden="true"
        className="flex w-max gap-10 whitespace-nowrap text-sm font-medium text-store-fg"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 18, ease: "linear", repeat: Infinity }}
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i}>{MESSAGE}</span>
        ))}
      </motion.div>
    </div>
  );
}
