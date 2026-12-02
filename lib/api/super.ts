import { apiFetch } from "./http";
import { USE_MOCK } from "./env";
import { mockSuperStores } from "./mock-data";
import type { StoreTheme, SuperStoreSummary } from "./types";

export interface CreateStoreInput {
  slug: string;
  name: string;
  whatsapp: string;
  theme: StoreTheme;
  ownerEmail: string;
  ownerPassword: string;
}

export async function listStores(token: string): Promise<SuperStoreSummary[]> {
  if (USE_MOCK) return mockSuperStores;
  return apiFetch<SuperStoreSummary[]>("/api/super/stores", { token });
}

export async function createStore(
  token: string,
  input: CreateStoreInput
): Promise<SuperStoreSummary> {
  if (USE_MOCK) {
    const created: SuperStoreSummary = {
      id: input.slug,
      slug: input.slug,
      name: input.name,
      whatsapp: input.whatsapp,
      theme: input.theme,
      active: true,
      ownerEmail: input.ownerEmail,
    };
    mockSuperStores.push(created);
    return created;
  }
  return apiFetch<SuperStoreSummary>("/api/super/stores", {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });
}

export async function setStoreActive(
  token: string,
  id: string,
  active: boolean
): Promise<SuperStoreSummary> {
  if (USE_MOCK) {
    const store = mockSuperStores.find((s) => s.id === id);
    if (!store) throw new Error("Loja não encontrada");
    store.active = active;
    return store;
  }
  return apiFetch<SuperStoreSummary>(`/api/super/stores/${id}/active`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ active }),
  });
}
