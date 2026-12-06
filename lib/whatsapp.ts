import { formatBRL } from "@/lib/catalog";

export interface WhatsAppOrder {
  productName: string;
  unitPrice: number;
  color: string | null;
  size: string | null;
  quantity: number;
  /** URL pública (absoluta) da foto. O wa.me não anexa arquivos, só texto. */
  imageUrl: string | null;
  /** Cor simulada na vitrine: a foto do link está na cor original da peça. */
  simulatedColor?: boolean;
}

const photoLine = (item: WhatsAppOrder) =>
  item.imageUrl
    ? `LINK DA FOTO: ${item.imageUrl}${item.simulatedColor ? " (foto na cor original; cor escolhida acima)" : ""}`
    : null;

export function buildOrderMessage(order: WhatsAppOrder): string {
  const lines = [
    "Olá! Gostaria de fazer um pedido.",
    "",
    `PRODUTO: ${order.productName}`,
    `PREÇO UNITÁRIO: ${formatBRL(order.unitPrice)}`,
    order.color ? `COR: ${order.color}` : null,
    order.size ? `TAMANHO: ${order.size}` : null,
    `QUANTIDADE: ${order.quantity}`,
    `TOTAL: ${formatBRL(order.unitPrice * order.quantity)}`,
    photoLine(order),
    "",
    "Gostaria de confirmar a disponibilidade deste produto.",
  ];
  return lines.filter((line) => line !== null).join("\n");
}

/** Número configurado pela loja (com DDI); aceita máscara, usa só os dígitos. */
export function whatsappDigits(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length >= 10 ? digits : null;
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const base = `https://wa.me/${phone}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export interface WhatsAppCart {
  items: WhatsAppOrder[];
  customerName?: string;
  note?: string;
}

/** Pedido da sacola: um bloco por item, total geral no fim. */
export function buildCartMessage(cart: WhatsAppCart): string {
  const name = cart.customerName?.trim();
  const note = cart.note?.trim();
  const total = cart.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const blocks = cart.items.map((item, index) =>
    [
      `${index + 1}) PRODUTO: ${item.productName}`,
      item.color ? `COR: ${item.color}` : null,
      item.size ? `TAMANHO: ${item.size}` : null,
      `QUANTIDADE: ${item.quantity}`,
      `PREÇO UNITÁRIO: ${formatBRL(item.unitPrice)}`,
      `SUBTOTAL: ${formatBRL(item.unitPrice * item.quantity)}`,
      photoLine(item),
    ]
      .filter((line) => line !== null)
      .join("\n")
  );

  return [
    "Olá! Gostaria de fazer um pedido.",
    name ? `\nNOME: ${name}` : null,
    "",
    blocks.join("\n\n"),
    "",
    `TOTAL DO PEDIDO: ${formatBRL(total)}`,
    note ? `OBSERVAÇÃO: ${note}` : null,
    "",
    "Gostaria de confirmar a disponibilidade destes produtos.",
  ]
    .filter((line) => line !== null)
    .join("\n");
}
