/** Assinatura das lojas que se cadastram sozinhas pela tela principal. */
import { addDays, dateOnly, todayBR } from "./billing.js";

export const PLAN_PRICE = 49.9;
export const PLAN_DESCRIPTION = "Assinatura mensal";
export const TRIAL_DAYS = 7;
export const GRACE_DAYS = 3;

/**
 * Vitrine sai do ar quando há cobrança em aberto vencida há mais de GRACE_DAYS.
 * Só vale para lojas do autocadastro; as criadas pelo super admin não mudam.
 */
export function isBlocked(store, today = todayBR()) {
  if (!store.selfSignup) return false;
  return store.invoices.some((i) => i.status === "PENDING" && addDays(dateOnly(i.dueDate), GRACE_DAYS) < today);
}
