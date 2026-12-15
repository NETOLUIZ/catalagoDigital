"use client";

import { useMemo, useState } from "react";
import { cn } from "cn";
import { ProductCard } from "./product-card";
import { visibleProducts } from "@/lib/catalog";
import type { Product } from "@/lib/api/types";

const ALL = "Todas";

export function StoreCatalog({
  products: allProducts,
  onSelect,
}: {
  products: Product[];
  onSelect: (product: Product) => void;
}) {
  // Mesma regra da vitrine Urban: só produtos ativos, destaques primeiro.
  const products = useMemo(() => visibleProducts(allProducts), [allProducts]);
  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return [ALL, ...unique];
  }, [products]);

  const [active, setActive] = useState(ALL);
  const filtered = active === ALL ? products : products.filter((p) => p.category === active);

  return (
    <div className="flex flex-1 flex-col gap-6 px-4 py-6">
      <h2 className="sr-only">Produtos</h2>
      <div
        role="group"
        aria-label="Filtrar por categoria"
        className="-mx-4 flex gap-4 overflow-x-auto px-4 py-2"
      >
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={active === category}
            onClick={() => setActive(category)}
            className={cn(
              "inline-flex min-h-11 min-w-20 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 text-sm font-medium shadow-md shadow-black/10 transition-shadow hover:shadow-lg",
              active === category
                ? "bg-store-accent text-store-accent-foreground"
                : "bg-transparent text-store-fg"
            )}
          >
            {category}
          </button>
        ))}
      </div>

      <p role="status" className="sr-only">
        {filtered.length} {filtered.length === 1 ? "produto" : "produtos"}
        {active !== ALL ? ` em ${active}` : ""}
      </p>

      {filtered.length === 0 ? (
        <p className="text-store-muted">Nenhum produto nessa categoria.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}
