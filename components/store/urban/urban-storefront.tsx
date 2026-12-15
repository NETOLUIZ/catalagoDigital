"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "cn";
import {
  ALL_CATEGORIES,
  bannersFor,
  categoriesOf,
  filterProducts,
  visibleProducts,
} from "@/lib/catalog";
import { buildWhatsAppUrl, whatsappDigits } from "@/lib/whatsapp";
import { scrollToId } from "@/lib/scroll";
import type { Product, StorePublic } from "@/lib/api/types";
import { UrbanHeader } from "./urban-header";
import { UrbanMenu } from "./urban-menu";
import { HeroCarousel } from "./hero-carousel";
import { SectionHeading } from "./section-heading";
import { ProductTile } from "./product-tile";
import { EditorialBanner } from "./editorial-banner";
import { PurchaseSheet, type SheetSelection } from "./purchase-sheet";
import { CartDrawer } from "./cart-drawer";
import { cartCount, useCartStore } from "@/lib/store/cart-store";
import { UrbanFooter } from "./urban-footer";

/** Quantos produtos entre um banner editorial e outro (múltiplo de 2 e 4 colunas). */
const PRODUCTS_PER_BLOCK = 8;

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const noopSubscribe = () => () => {};

/** true só no cliente: a sacola vem do localStorage e não existe no HTML do servidor. */
function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function UrbanStorefront({
  store,
  initialProductId,
}: {
  store: StorePublic;
  /** Link de produto enviado no WhatsApp (?p=id): a loja abre já com o produto aberto. */
  initialProductId?: string;
}) {
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<Product | null>(
    () => store.products.find((p) => p.active && p.id === initialProductId) ?? null
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /** Resultado da busca/filtro para leitores de tela (a lista muda sem mover o foco). */
  const [announcement, setAnnouncement] = useState("");
  const toastTimer = useRef<number | undefined>(undefined);

  const hydrated = useHydrated();
  const lines = useCartStore((s) => s.lines);
  const addLine = useCartStore((s) => s.addLine);
  const setStore = useCartStore((s) => s.setStore);
  const bagCount = hydrated ? cartCount(lines) : 0;

  // Sacola é por loja: ao trocar de loja, começa vazia.
  useEffect(() => setStore(store.slug), [store.slug, setStore]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const products = useMemo(() => visibleProducts(store.products), [store.products]);
  const categories = useMemo(() => categoriesOf(products), [products]);
  const filtered = useMemo(
    () => filterProducts(products, category, query),
    [products, category, query]
  );
  const heroBanners = useMemo(() => bannersFor(store.banners, "HERO"), [store.banners]);
  const editorials = useMemo(() => bannersFor(store.banners, "EDITORIAL"), [store.banners]);

  // Anuncia quantas peças sobraram, sem falar a cada letra digitada (debounce) e sem anunciar a carga inicial.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const total = filtered.length;
    const noun = total === 1 ? "peça encontrada" : "peças encontradas";
    const scope = query.trim()
      ? ` para “${query.trim()}”`
      : category !== ALL_CATEGORIES
        ? ` em ${category}`
        : "";
    const id = window.setTimeout(() => setAnnouncement(`${total} ${noun}${scope}`), 600);
    return () => window.clearTimeout(id);
  }, [filtered.length, category, query]);

  const phone = whatsappDigits(store.whatsapp);
  const whatsappUrl = phone ? buildWhatsAppUrl(phone) : null;
  const instagram = store.instagram?.replace(/^@/, "") || null;
  const instagramUrl = instagram ? `https://instagram.com/${instagram}` : null;

  const isBrowsingAll = category === ALL_CATEGORIES && !query.trim();
  const blocks = isBrowsingAll ? chunk(filtered, PRODUCTS_PER_BLOCK) : [filtered];
  const trailingEditorials = isBrowsingAll ? editorials.slice(blocks.length) : [];

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeSheet = useCallback(() => {
    setSelected(null);
    // Fechou o produto do link: tira o ?p= para não reabrir ao recarregar.
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }, []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const addToCart = useCallback(
    (item: SheetSelection) => {
      addLine(
        {
          productId: item.product.id,
          productName: item.product.name,
          unitPrice: item.unitPrice,
          imageUrl: item.imageUrl,
          maskUrl: item.maskUrl,
          tintHex: item.tintHex,
          color: item.color ?? "",
          size: item.size ?? "",
        },
        item.quantity
      );
      closeSheet();
      // Espera a ficha terminar de sair: enquanto o <dialog> está aberto, o resto da página é inerte
      // e o leitor de tela não anunciaria o aviso.
      window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(`${item.quantity}× ${item.product.name}`), 400);
    },
    [addLine, closeSheet]
  );

  function selectCategory(value: string) {
    setCategory(value);
    setMenuOpen(false);
    scrollToId("catalogo");
  }

  function countFor(value: string) {
    return value === ALL_CATEGORIES ? products.length : products.filter((p) => p.category === value).length;
  }

  return (
    <div id="topo" className="flex min-h-screen flex-col overflow-x-clip bg-cream font-urban-body text-charcoal">
      <a
        href="#latest-drop"
        className="skip-link bg-espresso px-4 py-3 text-sm font-bold text-cream [--focus-ring:var(--color-cream)]"
      >
        Pular para os produtos
      </a>

      <UrbanHeader
        name={store.name}
        logoUrl={store.logoUrl}
        whatsappUrl={whatsappUrl}
        searchOpen={searchOpen}
        query={query}
        onQueryChange={setQuery}
        onToggleSearch={() => {
          if (searchOpen) setQuery("");
          setSearchOpen((open) => !open);
        }}
        onOpenMenu={() => setMenuOpen(true)}
        cartCount={bagCount}
        onOpenCart={() => {
          setToast(null);
          setCartOpen(true);
        }}
      />

      <main className="flex-1">
        <div className="mx-auto max-w-[1440px] md:px-6 md:pt-6 lg:px-8">
          <HeroCarousel banners={heroBanners} storeName={store.name} tagline={store.tagline} />
        </div>

        <section
          id="catalogo"
          className="mx-auto max-w-[1440px] scroll-mt-16 px-3 pt-10 md:px-6 lg:scroll-mt-20 lg:px-8 lg:pt-16"
        >
          <SectionHeading
            id="latest-drop"
            index="(01) — Vitrine"
            title="Latest Drop"
            meta={`${filtered.length} ${filtered.length === 1 ? "peça" : "peças"}`}
          />

          <nav
            aria-label="Filtrar por categoria"
            className="sticky top-16 z-30 -mx-3 bg-cream/95 px-3 py-1 backdrop-blur-sm md:-mx-6 md:px-6 lg:top-20 lg:-mx-8 lg:px-8"
          >
            {/* py-2/px-1: folga interna para o anel de foco não ser cortado pela rolagem horizontal */}
            <ul
              role="list"
              className="flex gap-2 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {categories.map((value) => {
                const active = value === category;
                return (
                  <li key={value} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setCategory(value)}
                      aria-pressed={active}
                      className={cn(
                        "flex min-h-11 items-center gap-2 whitespace-nowrap rounded-[2px] px-4 text-[0.8125rem] font-bold uppercase tracking-[0.08em] transition-colors duration-300 active:scale-95",
                        active ? "bg-espresso text-cream" : "bg-sand text-charcoal hover:bg-line"
                      )}
                    >
                      {value}
                      <span className={cn("font-urban-mono text-xs", active ? "text-cream/70" : "text-store-muted")}>
                        {countFor(value)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {query.trim() && (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-store-muted">
              Resultados para “<span className="font-semibold text-charcoal">{query.trim()}</span>”
              <button
                type="button"
                onClick={() => setQuery("")}
                className="min-h-11 px-1 font-semibold text-espresso underline underline-offset-4"
              >
                Limpar busca
              </button>
            </p>
          )}

          {filtered.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-urban-display text-[length:var(--text-section)] uppercase text-espresso">
                Nada por aqui
              </p>
              <p className="mt-2 text-store-muted">Nenhuma peça encontrada com esse filtro.</p>
              <button
                type="button"
                onClick={() => {
                  setCategory(ALL_CATEGORIES);
                  setQuery("");
                }}
                className="mt-6 min-h-11 rounded-[2px] bg-espresso px-6 text-sm font-bold uppercase tracking-wider text-cream active:scale-95"
              >
                Ver todas as peças
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-16 lg:mt-6 lg:gap-24">
              {blocks.map((block, i) => (
                <Fragment key={i}>
                  <ul key={category} role="list" className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-12 wide:grid-cols-5">
                    {block.map((product) => (
                      <li key={product.id} className="flex min-w-0">
                        <ProductTile product={product} onBuy={setSelected} />
                      </li>
                    ))}
                  </ul>
                  {isBrowsingAll && editorials[i] && (
                    <EditorialBanner banner={editorials[i]} flipped={i % 2 === 1} />
                  )}
                </Fragment>
              ))}
              {trailingEditorials.map((banner, i) => (
                <EditorialBanner key={banner.id} banner={banner} flipped={(blocks.length + i) % 2 === 1} />
              ))}
            </div>
          )}
        </section>
      </main>

      <UrbanFooter
        name={store.name}
        tagline={store.tagline}
        logoUrl={store.logoUrl}
        instagram={instagram}
        instagramUrl={instagramUrl}
        whatsappUrl={whatsappUrl}
        address={store.address}
        businessInfo={store.businessInfo}
      />

      <UrbanMenu
        open={menuOpen}
        onClose={closeMenu}
        categories={categories}
        activeCategory={category}
        onSelectCategory={selectCategory}
        instagramUrl={instagramUrl}
        whatsappUrl={whatsappUrl}
      />

      <PurchaseSheet
        product={hydrated ? selected : null}
        whatsapp={phone}
        onClose={closeSheet}
        onAddToCart={addToCart}
      />

      <CartDrawer open={cartOpen} onClose={closeCart} products={store.products} whatsapp={phone} />

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 [--focus-ring:var(--color-cream)]"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex w-full max-w-[440px] items-center justify-between gap-3 rounded-[2px] bg-charcoal py-2 pl-4 pr-2 text-cream"
            >
              <p className="min-w-0 truncate text-sm">
                <span className="font-urban-mono text-xs uppercase tracking-[0.15em] text-cream/70">
                  Na sacola ·{" "}
                </span>
                {toast}
              </p>
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  setCartOpen(true);
                }}
                className="min-h-11 shrink-0 px-3 text-xs font-bold uppercase tracking-wider underline underline-offset-4"
              >
                Ver sacola
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
