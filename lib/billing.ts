import type { Invoice } from "@/lib/api/types";

/** "2026-12-10" → "10/12/2026" (sem passar por fuso horário). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function invoiceStatusLabel(invoice: Invoice): string {
  if (invoice.status === "PAID") return "Pago";
  if (invoice.status === "CANCELED") return "Cancelado";
  return invoice.overdue ? "Em atraso" : "Em aberto";
}

/** Dias até o vencimento (negativo = vencido), pelo calendário de Brasília. */
export function daysUntil(iso: string): number {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  return Math.round((Date.parse(iso) - Date.parse(today)) / 86_400_000);
}
