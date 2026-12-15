"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, MessageCircle, Search, ShoppingBag, X } from "lucide-react";
import { cn } from "cn";
import { resolveImageUrl } from "@/lib/api/env";
import { scrollToId } from "@/lib/scroll";

interface UrbanHeaderProps {
  name: string;
  logoUrl?: string | null;
  whatsappUrl: string | null;
  searchOpen: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onToggleSearch: () => void;
  onOpenMenu: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

const iconButton =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] text-espresso transition-colors hover:bg-sand active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso";

export function UrbanHeader({
  name,
  logoUrl,
  whatsappUrl,
  searchOpen,
  query,
  onQueryChange,
  onToggleSearch,
  onOpenMenu,
  cartCount,
  onOpenCart,
}: UrbanHeaderProps) {
  const reduceMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const logo = resolveImageUrl(logoUrl);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-2 md:px-6 lg:h-20 lg:px-8">
        <div className="flex items-center">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Abrir menu"
            aria-haspopup="dialog"
            className={iconButton}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <a
          href="#topo"
          className="flex min-w-0 items-center justify-center gap-2 px-2 text-espresso"
          aria-label={`${name}, voltar ao início`}
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="h-8 w-auto lg:h-10" />
          ) : null}
          <span className="truncate font-urban-display text-lg uppercase leading-none tracking-tight lg:text-2xl">
            {name}
          </span>
        </a>

        <div className="flex items-center justify-end gap-1">
          <button
            ref={toggleRef}
            type="button"
            onClick={onToggleSearch}
            aria-label={searchOpen ? "Fechar busca" : "Buscar produtos"}
            aria-expanded={searchOpen}
            aria-controls="busca-catalogo"
            className={cn(iconButton, searchOpen && "bg-sand")}
          >
            {searchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Falar com a loja no WhatsApp (abre em nova aba)"
              className={iconButton}
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Abrir sacola, ${cartCount} ${cartCount === 1 ? "item" : "itens"}`}
            aria-haspopup="dialog"
            className={cn(iconButton, "relative")}
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <AnimatePresence>
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={reduceMotion ? false : { scale: 0.4 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  aria-hidden="true"
                  className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-terracota px-1 font-urban-mono text-[10px] font-bold leading-none text-cream"
                >
                  {cartCount}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {searchOpen && (
          <motion.div
            id="busca-catalogo"
            key="search"
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden border-t border-line"
          >
            <search>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                scrollToId("catalogo");
              }}
              className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 md:px-6 lg:px-8"
            >
              <Search className="h-4 w-4 shrink-0 text-store-muted" aria-hidden="true" />
              <label htmlFor="busca-input" className="sr-only">
                Buscar produtos
              </label>
              <input
                id="busca-input"
                ref={inputRef}
                name="q"
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Escape") return;
                  // Fecha a busca e devolve o foco ao botão que a abriu (o campo deixa de existir).
                  e.stopPropagation();
                  onToggleSearch();
                  toggleRef.current?.focus();
                }}
                placeholder="Ex.: camiseta, tênis…"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                className="min-h-11 w-full min-w-0 bg-transparent font-urban-body text-base text-charcoal placeholder:text-store-muted"
              />
            </form>
            </search>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
