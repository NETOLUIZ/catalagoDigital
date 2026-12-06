"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search } from "lucide-react";
import { cn } from "cn";
import { getStore, listProducts, setProductActive } from "@/lib/api/admin";
import { resolveImageUrl } from "@/lib/api/env";
import { effectivePrice, formatBRL, hasPromo, isProductAvailable } from "@/lib/catalog";
import { useAuthStore } from "@/lib/store/auth-store";
import { PageHeader, Toggle, errorMessage, inputClass } from "@/components/admin/ui";
import { StoreLink } from "@/components/admin/store-link";
import type { Product } from "@/lib/api/types";

/** Painel: soma das quantidades (só quando o produto controla estoque). */
const stockTotal = (p: Product) => (p.stock ?? []).reduce((sum, s) => sum + s.qty, 0);

export default function ProdutosPage() {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");

  const products = useQuery({ queryKey: ["admin-products"], queryFn: () => listProducts(token) });
  const store = useQuery({ queryKey: ["admin-store", token], queryFn: () => getStore(token) });

  const toggle = useMutation({
    mutationFn: (p: Product) => setProductActive(token, p.id, !p.active),
    onSuccess: (updated) =>
      queryClient.setQueryData<Product[]>(["admin-products"], (list) =>
        list?.map((p) => (p.id === updated.id ? updated : p))
      ),
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.data ?? [];
    return q ? list.filter((p) => `${p.name} ${p.category}`.toLowerCase().includes(q)) : list;
  }, [products.data, query]);

  return (
    <>
      <PageHeader
        meta={products.data ? `${products.data.length} cadastrados` : undefined}
        title="Produtos"
        action={
          <Link
            href="/painel/produtos/novo"
            className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-espresso px-4 text-sm font-bold uppercase tracking-[0.1em] text-cream hover:bg-charcoal active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Novo produto
          </Link>
        }
      />

      {store.data && <StoreLink slug={store.data.slug} storeName={store.data.name} />}

      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-store-muted" aria-hidden="true" />
        <label htmlFor="busca-produto" className="sr-only">
          Buscar produto
        </label>
        <input
          id="busca-produto"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome ou categoria"
          className={cn(inputClass, "pl-9")}
        />
      </div>

      {products.isPending && <p className="text-store-muted">Carregando produtos…</p>}
      {products.error && (
        <p role="alert" className="font-semibold text-terracota">
          {errorMessage(products.error)}
        </p>
      )}
      {toggle.error && (
        <p role="alert" className="mb-3 font-semibold text-terracota">
          {errorMessage(toggle.error)}
        </p>
      )}

      {products.data?.length === 0 && (
        <div className="rounded-[4px] border border-dashed border-warm p-10 text-center">
          <p className="font-urban-display text-xl uppercase text-espresso">Nenhum produto ainda</p>
          <p className="mt-2 text-sm text-store-muted">Cadastre a primeira peça para ela aparecer na vitrine.</p>
        </div>
      )}

      <ul className="flex flex-col divide-y divide-line border-y border-line">
        {filtered.map((p) => {
          const image = resolveImageUrl(p.imageUrl);
          return (
            <li key={p.id} className="flex items-center gap-3 py-3">
              <div className="h-16 w-12 shrink-0 overflow-hidden rounded-[2px] bg-sand">
                {image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" className={cn("h-full w-full object-cover", !p.active && "opacity-40")} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className={cn("truncate font-semibold", !p.active && "text-store-muted")}>{p.name}</p>
                <p className="flex flex-wrap items-center gap-x-2 font-urban-mono text-xs text-store-muted">
                  <span>{p.category}</span>
                  <span className={hasPromo(p) ? "font-bold text-terracota" : "text-charcoal"}>
                    {formatBRL(effectivePrice(p))}
                  </span>
                  {!isProductAvailable(p) || (p.trackStock && stockTotal(p) === 0) ? (
                    <span className="uppercase text-terracota">Esgotado</span>
                  ) : (
                    p.trackStock && <span>{stockTotal(p)} em estoque</span>
                  )}
                  {p.maskUrl && <span className="uppercase">Cor simulada</span>}
                </p>
              </div>
              <div className="w-[104px] shrink-0">
                <Toggle
                  checked={p.active}
                  onChange={() => toggle.mutate(p)}
                  label={p.active ? "Na vitrine" : "Oculto"}
                />
              </div>
              <Link
                href={`/painel/produtos/${p.id}`}
                aria-label={`Editar ${p.name}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] text-espresso hover:bg-sand"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
