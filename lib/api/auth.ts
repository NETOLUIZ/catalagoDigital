import { ApiError, apiFetch } from "./http";
import { USE_MOCK } from "./env";
import { mockStores } from "./mock-data";
import type { AuthUser, LoginResult } from "./types";

export async function login(email: string, password: string): Promise<LoginResult> {
  if (USE_MOCK) {
    const entry = Object.values(mockStores).find((s) => s.owner.email === email);
    if (!entry || password.length < 4) {
      throw new ApiError("E-mail ou senha inválidos", 401);
    }
    return { token: `mock-token-${entry.owner.storeId}`, user: entry.owner };
  }

  return apiFetch<LoginResult>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export interface SignupInput {
  storeName: string;
  whatsapp: string;
  email?: string;
  password?: string;
  googleCredential?: string;
}

/** Autocadastro da loja. Só funciona com o backend real. */
export const signup = (input: SignupInput) =>
  apiFetch<LoginResult>("/api/auth/signup", { method: "POST", body: JSON.stringify(input) });

export const googleLogin = (credential: string, password?: string) =>
  apiFetch<LoginResult>("/api/auth/google", { method: "POST", body: JSON.stringify({ credential, password }) });

export async function getMe(token: string): Promise<AuthUser> {
  if (USE_MOCK) {
    const storeId = token.replace("mock-token-", "");
    const entry = mockStores[storeId];
    if (!entry) throw new ApiError("Sessão inválida", 401);
    return entry.owner;
  }

  return apiFetch<AuthUser>("/api/auth/me", { token });
}
