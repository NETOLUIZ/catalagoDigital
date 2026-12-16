import QRCode from "qrcode";
import { prisma } from "./db.js";
import { buildPixPayload } from "./pix.js";

/** Hoje no fuso da operação (Brasil), como "AAAA-MM-DD". */
export function todayBR() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** @db.Date chega como Date em UTC meia-noite: a parte da data é o dia certo. */
export const dateOnly = (d) => d.toISOString().slice(0, 10);

export function toInvoice(i) {
  const dueDate = dateOnly(i.dueDate);
  return {
    id: i.id,
    description: i.description,
    amount: Number(i.amount),
    dueDate,
    status: i.status,
    overdue: i.status === "PENDING" && dueDate < todayBR(),
    paidAt: i.paidAt ? i.paidAt.toISOString() : null,
  };
}

/** "AAAA-MM-DD" + n dias. */
export function addDays(isoDate, days) {
  return new Date(Date.parse(isoDate) + days * 86_400_000).toISOString().slice(0, 10);
}

/** "AAAA-MM-DD" + n meses, mantendo o dia (ou o último dia do mês, se não existir). */
export function addMonths(isoDate, months) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target;
}

export async function getPixSettings() {
  return (
    (await prisma.platformSettings.findUnique({ where: { id: "default" } })) ?? {
      pixKey: null,
      pixName: null,
      pixCity: null,
    }
  );
}

/** Pix copia-e-cola + QR (data URL PNG) de uma cobrança. null se o Pix não estiver configurado. */
export async function pixForInvoice(invoice) {
  const settings = await getPixSettings();
  if (!settings.pixKey || !settings.pixName || !settings.pixCity) return null;
  const payload = buildPixPayload({
    key: settings.pixKey,
    name: settings.pixName,
    city: settings.pixCity,
    amount: Number(invoice.amount),
    txid: invoice.id,
  });
  const qrDataUrl = await QRCode.toDataURL(payload, { margin: 1, width: 320, errorCorrectionLevel: "M" });
  return { payload, qrDataUrl, receiver: settings.pixName };
}
