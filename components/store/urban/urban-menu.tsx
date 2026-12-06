"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { cn } from "cn";

interface UrbanMenuProps {
  open: boolean;
  onClose: () => void;
  categories: string[];
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  instagramUrl: string | null;
  whatsappUrl: string | null;
}

/** Menu em tela cheia: categorias em tipografia oversized e contatos da loja. */
export function UrbanMenu({
  open,
  onClose,
  categories,
  activeCategory,
  onSelectCategory,
  instagramUrl,
  whatsappUrl,
}: UrbanMenuProps) {
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          data-theme="urban"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          initial={reduceMotion ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
          animate={reduceMotion ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)" }}
          exit={reduceMotion ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-espresso font-urban-body text-cream"
        >
          <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-4 md:px-6 lg:h-20 lg:px-8">
            <span className="font-urban-mono text-[11px] uppercase tracking-[0.2em] text-cream/70">
              Índice
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Fechar menu"
              className="flex h-11 w-11 items-center justify-center rounded-[2px] transition-colors hover:bg-cream/10 active:scale-95"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Categorias"
            className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-10 md:px-6 lg:px-8"
          >
            <ol className="flex flex-col">
              {categories.map((category, index) => (
                <li key={category} className="border-b border-cream/15">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    aria-current={category === activeCategory ? "true" : undefined}
                    className="group flex w-full items-baseline gap-4 py-3 text-left"
                  >
                    <span className="w-8 shrink-0 font-urban-mono text-[11px] text-cream/60">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={cn(
                        "break-words font-urban-display text-[clamp(1.75rem,1rem+4vw,3.5rem)] uppercase leading-[1.05] transition-colors",
                        category === activeCategory
                          ? "underline decoration-terracota decoration-4 underline-offset-8"
                          : "group-hover:text-cream/70"
                      )}
                    >
                      {category}
                    </span>
                  </button>
                </li>
              ))}
            </ol>

            {(instagramUrl || whatsappUrl) && (
              <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 font-urban-mono text-xs uppercase tracking-[0.15em]">
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 hover:text-cream/70"
                  >
                    Instagram <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 hover:text-cream/70"
                  >
                    WhatsApp <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </nav>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
