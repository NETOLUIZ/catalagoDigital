"use client";

import { useQuery } from "@tanstack/react-query";
import { listProducts } from "@/lib/api/admin";
import { useAuthStore } from "@/lib/store/auth-store";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export default function NovoProdutoPage() {
  const token = useAuthStore((s) => s.token)!;
  const products = useQuery({ queryKey: ["admin-products"], queryFn: () => listProducts(token) });

  return (
    <>
      <PageHeader meta="Produtos" title="Novo produto" />
      <ProductForm categories={(products.data ?? []).map((p) => p.category)} />
    </>
  );
}
