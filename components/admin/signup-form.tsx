"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { signup } from "@/lib/api/auth";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button, Field, errorMessage, inputClass } from "./ui";

export function SignupForm() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [storeName, setStoreName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { token, user } = await signup({ storeName: storeName.trim(), whatsapp, email: email.trim(), password });
      setSession(token, user);
      router.replace("/painel/loja");
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <main data-theme="urban" className="flex min-h-screen items-center justify-center bg-cream px-4 py-10 font-urban-body text-charcoal">
      <form onSubmit={onSubmit} className="w-full max-w-sm">
        <p className="font-urban-mono text-[11px] uppercase tracking-[0.2em] text-terracota">7 dias grátis · depois R$ 49,90/mês</p>
        <h1 className="mt-1 font-urban-display text-[length:var(--text-hero)] uppercase leading-[0.95] text-espresso">
          Criar minha loja
        </h1>
        <div className="mt-8 flex flex-col gap-4">
          <Field label="Nome da loja">
            {(id) => (
              <input
                id={id}
                name="organization"
                autoComplete="organization"
                required
                minLength={2}
                maxLength={80}
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="WhatsApp da loja" hint="Com DDD. É nele que os pedidos chegam.">
            {(id) => (
              <input
                id={id}
                name="tel"
                type="tel"
                autoComplete="tel-national"
                required
                placeholder="85 99999-9999"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="E-mail" hint="Será o seu login.">
            {(id) => (
              <input
                id={id}
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Crie uma senha" hint="Pelo menos 8 caracteres.">
            {(id) => (
              <div className="flex gap-2">
                <input
                  id={id}
                  name="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={100}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-line text-espresso hover:bg-sand"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            )}
          </Field>
          {error && (
            <p role="alert" className="text-sm font-semibold text-terracota">
              {error}
            </p>
          )}
          <Button type="submit" loading={loading} className="mt-2 w-full">
            Criar minha loja
          </Button>
          <Link href="/painel/login" className="min-h-11 content-center text-center text-sm underline underline-offset-4">
            Já tenho loja
          </Link>
        </div>
      </form>
    </main>
  );
}
