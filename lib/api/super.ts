import { apiFetch } from "./http";
import type { Brand } from "@/lib/brand";
import type {
  Invoice,
  InvoiceStatus,
  PlatformSettings,
  StoreTheme,
  SuperStoreDetail,
  SuperStoreSummary,
} from "./types";

/** Painel da plataforma (Korentech). Só funciona com o backend real. */

export interface CreateStoreInput {
  name: string;
  slug: string;
  theme: StoreTheme;
  whatsapp: string | null;
  ownerEmail: string;
  ownerPassword: string;
}

export interface UpdateStoreInput {
  name: string;
  slug: string;
  active: boolean;
  ownerEmail: string;
}

export interface CreateInvoicesInput {
  description: string;
  amount: number;
  /** "AAAA-MM-DD" */
  firstDueDate: string;
  months: number;
}

export const listStores = (token: string) =>
  apiFetch<SuperStoreSummary[]>("/api/super/stores", { token });

export const getStoreDetail = (token: string, id: string) =>
  apiFetch<SuperStoreDetail>(`/api/super/stores/${id}`, { token });

export const createStore = (token: string, input: CreateStoreInput) =>
  apiFetch<SuperStoreSummary>("/api/super/stores", { method: "POST", token, body: JSON.stringify(input) });

export const updateStore = (token: string, id: string, input: UpdateStoreInput) =>
  apiFetch<SuperStoreSummary>(`/api/super/stores/${id}`, { method: "PUT", token, body: JSON.stringify(input) });

export const resetOwnerPassword = (token: string, id: string, password: string) =>
  apiFetch<void>(`/api/super/stores/${id}/owner-password`, {
    method: "PUT",
    token,
    body: JSON.stringify({ password }),
  });

export const createInvoices = (token: string, storeId: string, input: CreateInvoicesInput) =>
  apiFetch<{ created: number }>(`/api/super/stores/${storeId}/invoices`, {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });

export const setInvoiceStatus = (token: string, id: string, status: InvoiceStatus) =>
  apiFetch<Invoice>(`/api/super/invoices/${id}`, { method: "PATCH", token, body: JSON.stringify({ status }) });

export const getSettings = (token: string) => apiFetch<PlatformSettings>("/api/super/settings", { token });

export const updateSettings = (token: string, input: { pixKey: string; pixName: string; pixCity: string }) =>
  apiFetch<PlatformSettings>("/api/super/settings", { method: "PUT", token, body: JSON.stringify(input) });

/** Identidade visual da loja (60/30/10 + fonte). Salvar também fixa o tema URBAN. */
export const updateBrand = (token: string, id: string, input: Brand & { theme: StoreTheme }) =>
  apiFetch<SuperStoreSummary>(`/api/super/stores/${id}/brand`, { method: "PUT", token, body: JSON.stringify(input) });
