"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { cn } from "cn";
import { getInvoicePix, listMyInvoices } from "@/lib/api/admin";
import { formatBRL } from "@/lib/catalog";
import { daysUntil, formatDate, invoiceStatusLabel } from "@/lib/billing";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button, PageHeader, Section, errorMessage } from "@/components/admin/ui";
import type { Invoice } from "@/lib/api/types";

function dueText(invoice: Invoice) {
  const days = daysUntil(invoice.dueDate);
  if (days < 0) return `Venceu há ${-days} ${days === -1 ? "dia" : "dias"}`;
  if (days === 0) return "Vence hoje";
  if (days === 1) return "Vence amanhã";
  return `Vence em ${days} dias`;
}

export default function PagamentosPage() {
  const token = useAuthStore((s) => s.token)!;
  const invoices = useQuery({ queryKey: ["my-invoices"], queryFn: () => listMyInvoices(token) });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const pending = (invoices.data ?? []).filter((i) => i.status === "PENDING");
  const selected = pending.find((i) => i.id === selectedId) ?? pending[0] ?? null;

  return (
    <>
      <PageHeader meta="Assinatura" title="Pagamentos" />
      {invoices.isPending && <p className="text-store-muted">Carregando…</p>}
      {invoices.error && (
        <p role="alert" className="font-semibold text-terracota">
          {errorMessage(invoices.error)}
        </p>
      )}

      {invoices.data && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
          {selected ? (
            <PixCard key={selected.id} invoice={selected} />
          ) : (
            <Section title="Tudo em dia">
              <p className="text-sm text-store-muted">Você não tem pagamentos em aberto. Obrigado!</p>
            </Section>
          )}

          <Section title="Histórico">
            {invoices.data.length === 0 ? (
              <p className="text-sm text-store-muted">Nenhuma cobrança ainda.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {invoices.data.map((inv) => {
                  const isSelected = inv.id === selected?.id;
                  return (
                    <li key={inv.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 py-2", isSelected && "bg-sand/60")}>
                      <div className="min-w-0 flex-1 px-1">
                        <p className="truncate text-sm font-semibold">{inv.description}</p>
                        <p className="font-urban-mono text-xs text-store-muted">vence {formatDate(inv.dueDate)}</p>
                      </div>
                      <span className="font-urban-mono text-sm font-bold">{formatBRL(inv.amount)}</span>
                      <span
                        className={cn(
                          "px-1.5 py-0.5 font-urban-mono text-[10px] font-bold uppercase",
                          inv.status === "PAID" ? "bg-espresso text-cream" : inv.overdue ? "bg-terracota text-cream" : "bg-sand"
                        )}
                      >
                        {invoiceStatusLabel(inv)}
                      </span>
                      {inv.status === "PENDING" && !isSelected && (
                        <Button variant="ghost" className="px-2 text-xs" onClick={() => setSelectedId(inv.id)}>
                          Pagar esta
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        </div>
      )}
    </>
  );
}

function PixCard({ invoice }: { invoice: Invoice }) {
  const token = useAuthStore((s) => s.token)!;
  const pix = useQuery({
    queryKey: ["invoice-pix", invoice.id],
    queryFn: () => getInvoicePix(token, invoice.id),
    staleTime: Infinity,
    retry: false,
  });
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!pix.data) return;
    await navigator.clipboard.writeText(pix.data.payload);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  return (
    <section
      aria-labelledby="pix-titulo"
      className={cn("rounded-[4px] border-2 p-5", invoice.overdue ? "border-terracota" : "border-espresso")}
    >
      <p className={cn("font-urban-mono text-[11px] font-bold uppercase tracking-[0.15em]", invoice.overdue ? "text-terracota" : "text-store-muted")}>
        {dueText(invoice)} · {formatDate(invoice.dueDate)}
      </p>
      <h2 id="pix-titulo" className="mt-1 font-urban-display text-lg uppercase text-espresso">
        {invoice.description}
      </h2>
      <p className="mt-1 font-urban-mono text-3xl font-bold text-espresso">{formatBRL(invoice.amount)}</p>

      {pix.isPending && <p className="mt-4 text-sm text-store-muted">Gerando QR Code…</p>}
      {pix.error && (
        <p role="alert" className="mt-4 text-sm font-semibold text-terracota">
          {errorMessage(pix.error)}
        </p>
      )}
      {pix.data && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pix.data.qrDataUrl}
            alt={`QR Code Pix de ${formatBRL(invoice.amount)}`}
            className="mx-auto mt-4 aspect-square w-full max-w-[260px] bg-white p-2"
          />
          <p className="mt-2 text-center text-xs text-store-muted">Recebedor: {pix.data.receiver}</p>

          <p className="mt-4 font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">Pix copia e cola</p>
          <p className="mt-1 break-all rounded-[2px] bg-sand p-2 font-urban-mono text-[11px] leading-relaxed">
            {pix.data.payload}
          </p>
          <Button onClick={copy} className="mt-3 w-full">
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copied ? "Copiado!" : "Copiar código Pix"}
          </Button>
          <p className="mt-3 text-xs text-store-muted">
            Abra o app do seu banco, escolha Pix → Ler QR Code ou Pix copia e cola. A confirmação aparece aqui em até 1 dia
            útil após o pagamento.
          </p>
        </>
      )}
    </section>
  );
}
