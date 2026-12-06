import type { Banner, BannerPlacement, Product } from "@/lib/api/types";

export const ALL_CATEGORIES = "Todos";

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Preço cobrado: o promocional, quando existir e for menor que o cheio. */
export function effectivePrice(product: Product): number {
  const promo = product.promoPrice;
  return promo != null && promo < product.price ? promo : product.price;
}

export function hasPromo(product: Product): boolean {
  return effectivePrice(product) < product.price;
}

export function discountPercent(product: Product): number {
  if (!hasPromo(product)) return 0;
  return Math.round((1 - effectivePrice(product) / product.price) * 100);
}

export function isProductAvailable(product: Product): boolean {
  return product.available !== false;
}

export function isVariantAvailable(
  product: Product,
  color: string | null,
  size: string | null
): boolean {
  if (!isProductAvailable(product)) return false;
  return !(product.unavailableVariants ?? []).some(
    (v) => (color == null || v.color === color) && (size == null || v.size === size)
  );
}

/** Cor tem pelo menos um tamanho disponível (ou não há tamanhos). */
export function isColorAvailable(product: Product, color: string): boolean {
  if (product.sizes.length === 0) return isVariantAvailable(product, color, null);
  return product.sizes.some((size) => isVariantAvailable(product, color, size));
}

/** Produtos ativos, destaques primeiro, mantendo a ordem original no resto. */
export function visibleProducts(products: Product[]): Product[] {
  const active = products.filter((p) => p.active);
  return [...active.filter((p) => p.featured), ...active.filter((p) => !p.featured)];
}

export function categoriesOf(products: Product[]): string[] {
  return [ALL_CATEGORIES, ...Array.from(new Set(products.map((p) => p.category)))];
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export function filterProducts(products: Product[], category: string, query: string): Product[] {
  const q = normalize(query.trim());
  return products.filter((p) => {
    if (category !== ALL_CATEGORIES && p.category !== category) return false;
    if (!q) return true;
    return normalize(`${p.name} ${p.category} ${p.description}`).includes(q);
  });
}

export function bannersFor(banners: Banner[] | undefined, placement: BannerPlacement): Banner[] {
  return (banners ?? [])
    .filter((b) => b.active && b.placement === placement)
    .sort((a, b) => a.order - b.order);
}
