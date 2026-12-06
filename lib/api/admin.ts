import { ApiError, apiFetch } from "./http";
import { USE_MOCK } from "./env";
import { mockStores } from "./mock-data";
import type {
  AdminSummary,
  Invoice,
  InvoicePix,
  Banner,
  BannerInput,
  Order,
  OrderStatus,
  Product,
  Store,
  StoreInput,
} from "./types";

function mockEntryFromToken(token: string) {
  const storeId = token.replace("mock-token-", "");
  const entry = mockStores[storeId];
  if (!entry) throw new ApiError("Sessão inválida", 401);
  return entry;
}

export async function getStore(token: string): Promise<Store> {
  if (USE_MOCK) {
    const { store } = mockEntryFromToken(token);
    return {
      id: store.slug,
      slug: store.slug,
      name: store.name,
      tagline: store.tagline,
      whatsapp: store.whatsapp,
      theme: store.theme,
    };
  }
  return apiFetch<Store>("/api/admin/store", { token });
}

export async function updateStore(token: string, input: StoreInput): Promise<Store> {
  if (USE_MOCK) {
    const { store } = mockEntryFromToken(token);
    Object.assign(store, input);
    return {
      id: store.slug,
      slug: store.slug,
      name: store.name,
      tagline: store.tagline,
      whatsapp: store.whatsapp,
      theme: store.theme,
    };
  }
  return apiFetch<Store>("/api/admin/store", {
    method: "PUT",
    token,
    body: JSON.stringify(input),
  });
}

export async function getProduct(token: string, id: string): Promise<Product> {
  if (USE_MOCK) {
    const product = mockEntryFromToken(token).store.products.find((p) => p.id === id);
    if (!product) throw new ApiError("Produto não encontrado", 404);
    return product;
  }
  return apiFetch<Product>(`/api/admin/products/${id}`, { token });
}

export async function listProducts(token: string): Promise<Product[]> {
  if (USE_MOCK) {
    return mockEntryFromToken(token).store.products;
  }
  return apiFetch<Product[]>("/api/admin/products", { token });
}

export async function createProduct(
  token: string,
  input: Omit<Product, "id">
): Promise<Product> {
  if (USE_MOCK) {
    const entry = mockEntryFromToken(token);
    const product: Product = { ...input, id: `p-${Date.now()}` };
    entry.store.products.push(product);
    return product;
  }
  return apiFetch<Product>("/api/admin/products", {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });
}

export async function updateProduct(
  token: string,
  id: string,
  input: Omit<Product, "id">
): Promise<Product> {
  if (USE_MOCK) {
    const entry = mockEntryFromToken(token);
    const index = entry.store.products.findIndex((p) => p.id === id);
    if (index === -1) throw new ApiError("Produto não encontrado", 404);
    const updated: Product = { ...input, id };
    entry.store.products[index] = updated;
    return updated;
  }
  return apiFetch<Product>(`/api/admin/products/${id}`, {
    method: "PUT",
    token,
    body: JSON.stringify(input),
  });
}

export async function deleteProduct(token: string, id: string): Promise<void> {
  if (USE_MOCK) {
    const entry = mockEntryFromToken(token);
    entry.store.products = entry.store.products.filter((p) => p.id !== id);
    return;
  }
  await apiFetch<void>(`/api/admin/products/${id}`, { method: "DELETE", token });
}

export async function setProductActive(
  token: string,
  id: string,
  active: boolean
): Promise<Product> {
  if (USE_MOCK) {
    const entry = mockEntryFromToken(token);
    const product = entry.store.products.find((p) => p.id === id);
    if (!product) throw new ApiError("Produto não encontrado", 404);
    product.active = active;
    return product;
  }
  return apiFetch<Product>(`/api/admin/products/${id}/active`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ active }),
  });
}

export async function uploadFile(token: string, file: File): Promise<{ url: string }> {
  if (USE_MOCK) {
    return { url: URL.createObjectURL(file) };
  }
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<{ url: string }>("/api/admin/uploads", {
    method: "POST",
    token,
    body: formData,
  });
}

/** Gera com IA o recorte (PNG transparente) de uma foto já enviada. Só com o backend real. */
export function generateAiMask(token: string, imageUrl: string): Promise<{ url: string }> {
  return apiFetch<{ url: string }>("/api/admin/uploads/ai-mask", {
    method: "POST",
    token,
    body: JSON.stringify({ imageUrl }),
  });
}

export async function listOrders(token: string, status?: OrderStatus): Promise<Order[]> {
  if (USE_MOCK) {
    const orders = mockEntryFromToken(token).orders;
    return status ? orders.filter((o) => o.status === status) : orders;
  }
  const query = status ? `?status=${status}` : "";
  return apiFetch<Order[]>(`/api/admin/orders${query}`, { token });
}

export async function updateOrderStatus(
  token: string,
  id: string,
  status: OrderStatus
): Promise<Order> {
  if (USE_MOCK) {
    const entry = mockEntryFromToken(token);
    const order = entry.orders.find((o) => o.id === id);
    if (!order) throw new ApiError("Pedido não encontrado", 404);
    order.status = status;
    return order;
  }
  return apiFetch<Order>(`/api/admin/orders/${id}/status`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ status }),
  });
}

export async function getSummary(token: string): Promise<AdminSummary> {
  if (USE_MOCK) {
    return mockEntryFromToken(token).summary;
  }
  return apiFetch<AdminSummary>("/api/admin/summary", { token });
}

// ---------- Banners (somente API real) ----------

export async function listBanners(token: string): Promise<Banner[]> {
  return apiFetch<Banner[]>("/api/admin/banners", { token });
}

export async function createBanner(token: string, input: BannerInput): Promise<Banner> {
  return apiFetch<Banner>("/api/admin/banners", {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });
}

export async function updateBanner(token: string, id: string, input: BannerInput): Promise<Banner> {
  return apiFetch<Banner>(`/api/admin/banners/${id}`, {
    method: "PUT",
    token,
    body: JSON.stringify(input),
  });
}

export async function deleteBanner(token: string, id: string): Promise<void> {
  await apiFetch<void>(`/api/admin/banners/${id}`, { method: "DELETE", token });
}

export async function reorderBanners(token: string, ids: string[]): Promise<void> {
  await apiFetch<void>("/api/admin/banners-order", {
    method: "PUT",
    token,
    body: JSON.stringify({ ids }),
  });
}

// ---------- Pagamentos da assinatura ----------

export async function listMyInvoices(token: string): Promise<Invoice[]> {
  return apiFetch<Invoice[]>("/api/admin/invoices", { token });
}

export async function getInvoicePix(token: string, id: string): Promise<InvoicePix> {
  return apiFetch<InvoicePix>(`/api/admin/invoices/${id}/pix`, { token });
}
