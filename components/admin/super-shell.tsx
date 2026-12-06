"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { LogOut, QrCode, Store as StoreIcon } from "lucide-react";
import { cn } from "cn";
import { getMe } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/http";
import { useAuthStore } from "@/lib/store/auth-store";

const NAV = [
  { href: "/super/lojas", label: "Lojas", icon: StoreIcon },
  { href: "/super/pix", label: "Pix de recebimento", icon: QrCode },
];

const noopSubscribe = () => () => {};

/** Área da plataforma (Korentech). Só entra quem tem papel SUPER. */
export function SuperShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  const logout = useAuthStore((s) => s.logout);
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  // Confere o token no servidor (expirado → volta ao login).
  const me = useQuery({ queryKey: ["me", token], queryFn: () => getMe(token!), enabled: !!token, retry: false });
  const expired = me.error instanceof ApiError && me.error.status === 401;

  useEffect(() => {
    if (!hydrated) return;
    if (token && role === "OWNER") {
      router.replace("/painel/produtos");
      return;
    }
    if (!token || expired) {
      if (expired) logout();
      router.replace(`/painel/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, token, role, expired, logout, router, pathname]);

  if (!hydrated || !token || role !== "SUPER") {
    return <div data-theme="urban" className="min-h-screen bg-cream" />;
  }

  return (
    <div data-theme="urban" className="flex min-h-screen flex-col bg-cream font-urban-body text-charcoal">
      <header className="sticky top-0 z-30 border-b border-line bg-espresso text-cream">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div>
            <p className="font-urban-mono text-[10px] uppercase tracking-[0.2em] text-cream/70">Plataforma</p>
            <p className="font-urban-display text-base uppercase leading-tight">Korentech · Catálogo</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/painel/login");
            }}
            aria-label="Sair"
            className="flex h-11 w-11 items-center justify-center rounded-[2px] hover:bg-cream/10"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Seções da plataforma" className="mx-auto max-w-6xl px-2">
          <ul className="flex gap-1 overflow-x-auto">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm font-bold uppercase tracking-[0.08em]",
                      active ? "border-terracota text-cream" : "border-transparent text-cream/70 hover:text-cream"
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:py-10">{children}</main>
    </div>
  );
}
