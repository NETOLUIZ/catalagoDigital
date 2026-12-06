"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getProduct, listProducts } from "@/lib/api/admin";
import { useAuthStore } from "@/lib/store/auth-store";
import { PageHeader, errorMessage } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export default function EditarProdutoPage() {
  const { id } = useParams<{ id: string }>();
  const token = useAuthStore((s) => s.token)!;
  const product = useQuery({ queryKey: ["admin-product", id], queryFn: () => getProduct(token, id) });
  const products = useQuery({ queryKey: ["admin-products"], queryFn: () => listProducts(token) });

  return (
    <>
      <PageHeader meta="Editar produto" title={product.data?.name ?? "Produto"} />
      {product.isPending && <p className="text-store-muted">Carregando…</p>}
      {product.error && (
        <p role="alert" className="font-semibold text-terracota">
          {errorMessage(product.error)}
        </p>
      )}
      {product.data && (
        <ProductForm
          key={product.data.id}
          product={product.data}
          categories={(products.data ?? []).map((p) => p.category)}
        />
      )}
    </>
  );
}
