"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CreditCard, ExternalLink, Image as ImageIcon, LogOut, Package, Store as StoreIcon } from "lucide-react";
import { cn } from "cn";
import { getStore, listMyInvoices } from "@/lib/api/admin";
import { formatBRL } from "@/lib/catalog";
import { daysUntil, formatDate } from "@/lib/billing";
import { ApiError } from "@/lib/api/http";
import { useAuthStore } from "@/lib/store/auth-store";

const NAV = [
  { href: "/painel/produtos", label: "Produtos", icon: Package },
  { href: "/painel/banners", label: "Banners", icon: ImageIcon },
  { href: "/painel/loja", label: "Loja", icon: StoreIcon },
  { href: "/painel/pagamentos", label: "Pagamentos", icon: CreditCard },
];

/** Aviso quando há cobrança vencida ou vencendo nos próximos dias. */
const WARN_DAYS = 5;

const noopSubscribe = () => () => {};

export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  const logout = useAuthStore((s) => s.logout);
  // A sessão vem do localStorage: só decide o redirecionamento depois de montar no cliente.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const store = useQuery({
    queryKey: ["admin-store", token],
    queryFn: () => getStore(token!),
    enabled: !!token,
    retry: false,
  });

  const expired = store.error instanceof ApiError && store.error.status === 401;

  const invoices = useQuery({
    queryKey: ["my-invoices"],
    queryFn: () => listMyInvoices(token!),
    enabled: !!token && role === "OWNER",
    retry: false,
  });
  const nextDue = (invoices.data ?? [])
    .filter((i) => i.status === "PENDING")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const overdueCount = (invoices.data ?? []).filter((i) => i.overdue).length;
  const showWarning = nextDue && (nextDue.overdue || daysUntil(nextDue.dueDate) <= WARN_DAYS);

  useEffect(() => {
    if (!hydrated) return;
    if (token && role === "SUPER") {
      router.replace("/super/lojas");
      return;
    }
    if (!token || expired) {
      if (expired) logout();
      router.replace(`/painel/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, token, role, expired, logout, router, pathname]);

  if (!hydrated || !token || role === "SUPER") {
    return <div data-theme="urban" className="min-h-screen bg-cream" />;
  }

  return (
    <div data-theme="urban" className="flex min-h-screen flex-col bg-cream font-urban-body text-charcoal">
      <header className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <div className="min-w-0">
            <p className="font-urban-mono text-[10px] uppercase tracking-[0.2em] text-terracota">Painel</p>
            <p className="truncate font-urban-display text-base uppercase leading-tight text-espresso">
              {store.data?.name ?? "…"}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {store.data && (
              <a
                href={`/${store.data.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 rounded-[2px] px-3 text-xs font-bold uppercase tracking-wider text-espresso hover:bg-sand"
              >
                <span className="hidden sm:inline">Ver vitrine</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                logout();
                router.replace("/painel/login");
              }}
              aria-label="Sair"
              className="flex h-11 w-11 items-center justify-center rounded-[2px] text-espresso hover:bg-sand"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <nav aria-label="Seções do painel" className="mx-auto max-w-6xl px-2">
          <ul className="flex gap-1 overflow-x-auto">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-bold uppercase tracking-[0.08em] transition-colors",
                      active ? "border-terracota text-espresso" : "border-transparent text-store-muted hover:text-espresso"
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
      {showWarning && !pathname.startsWith("/painel/pagamentos") && (
        <div
          role="status"
          className={cn("border-b", overdueCount ? "border-terracota bg-terracota text-cream" : "border-line bg-sand text-charcoal")}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="flex-1">
              {overdueCount
                ? `Você tem ${overdueCount} ${overdueCount === 1 ? "pagamento em atraso" : "pagamentos em atraso"}.`
                : `Sua mensalidade de ${formatBRL(nextDue.amount)} vence em ${formatDate(nextDue.dueDate)}.`}
            </p>
            <Link href="/painel/pagamentos" className="min-h-11 content-center font-bold uppercase tracking-wider underline underline-offset-4">
              Pagar com Pix
            </Link>
          </div>
        </div>
      )}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:py-10">{children}</main>
    </div>
  );
}
