import { ApiError, apiFetch } from "./http";
import { USE_MOCK } from "./env";
import { mockStores } from "./mock-data";
import type { CreateOrderInput, CreateOrderResult, StorePublic } from "./types";

export async function getPublicStore(slug: string): Promise<StorePublic | null> {
  if (USE_MOCK) {
    return mockStores[slug]?.store ?? null;
  }

  try {
    return await apiFetch<StorePublic>(`/api/public/${slug}`, { cache: "no-store" });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function createPublicOrder(
  slug: string,
  input: CreateOrderInput
): Promise<CreateOrderResult> {
  if (USE_MOCK) {
    const entry = mockStores[slug];
    if (!entry) throw new ApiError("Loja não encontrada", 404);
    if (!entry.store.whatsapp) throw new ApiError("Loja sem WhatsApp configurado", 422);

    const total = input.items.reduce((sum, item) => {
      const product = entry.store.products.find((p) => p.id === item.productId);
      return sum + (product?.price ?? 0) * item.qty;
    }, 0);

    const lines = input.items.map((item) => {
      const product = entry.store.products.find((p) => p.id === item.productId);
      return `${item.qty}x ${product?.name ?? item.productId} (${item.color}, ${item.size})`;
    });
    const message = [
      `Pedido de ${input.customerName}`,
      ...lines,
      `Total: R$ ${total.toFixed(2)}`,
      input.note ? `Obs: ${input.note}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    return {
      orderId: `mock-${Date.now()}`,
      total,
      whatsappUrl: `https://wa.me/${entry.store.whatsapp}?text=${encodeURIComponent(message)}`,
    };
  }

  return apiFetch<CreateOrderResult>(`/api/public/${slug}/orders`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}
