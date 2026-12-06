"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { login } from "@/lib/api/auth";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button, Field, errorMessage, inputClass } from "./ui";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const next = params.get("next");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { token, user } = await login(email.trim(), password);
      setSession(token, user);
      // Cada papel tem sua área; o "next" só vale se for da área certa.
      const area = user.role === "SUPER" ? "/super" : "/painel";
      router.replace(next && next.startsWith(area) ? next : user.role === "SUPER" ? "/super/lojas" : "/painel/produtos");
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <div data-theme="urban" className="flex min-h-screen items-center justify-center bg-cream px-4 font-urban-body text-charcoal">
      <form onSubmit={onSubmit} className="w-full max-w-sm" noValidate>
        <p className="font-urban-mono text-[11px] uppercase tracking-[0.2em] text-terracota">Painel da loja</p>
        <h1 className="mt-1 font-urban-display text-[length:var(--text-hero)] uppercase leading-[0.95] text-espresso">
          Entrar
        </h1>
        <div className="mt-8 flex flex-col gap-4">
          <Field label="E-mail">
            {(id) => (
              <input
                id={id}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Senha">
            {(id) => (
              <input
                id={id}
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          {error && (
            <p role="alert" className="text-sm font-semibold text-terracota">
              {error}
            </p>
          )}
          <Button type="submit" loading={loading} disabled={!email || !password} className="mt-2 w-full">
            Entrar
          </Button>
        </div>
      </form>
    </div>
  );
}
