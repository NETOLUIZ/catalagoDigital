import { formatBRL } from "@/lib/catalog";

export interface WhatsAppOrder {
  productName: string;
  unitPrice: number;
  /** Preço cheio, quando o item está em promoção (maior que `unitPrice`). */
  originalPrice?: number | null;
  /** Descrição do produto; entra resumida na mensagem. */
  description?: string | null;
  color: string | null;
  size: string | null;
  quantity: number;
  /**
   * Link do produto na vitrine. O WhatsApp não envia a foto junto com o texto de um link wa.me,
   * mas monta um cartão com foto, nome, preço e descrição a partir das tags OG da página do produto.
   * Esse cartão aparece para o primeiro link da mensagem.
   */
  productUrl: string | null;
  /** Cor simulada na vitrine: a foto do link está na cor original da peça. */
  simulatedColor?: boolean;
}

/** Página da loja já aberta no produto (?p=id); a vitrine abre o produto e a prévia usa a foto dele. */
export function productPageUrl(slug: string, productId: string): string {
  return `${window.location.origin}/${slug}?p=${encodeURIComponent(productId)}`;
}

/** Texto livre sem os caracteres que o WhatsApp interpreta como formatação (*negrito*, _itálico_, ~riscado~). */
function plain(text: string): string {
  return text.replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim();
}

/** Descrição resumida: corta em palavra inteira para a mensagem não virar um textão. */
function summary(text: string | null | undefined, max = 140): string | null {
  const value = plain(text ?? "");
  if (!value) return null;
  if (value.length <= max) return value;
  return `${value.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/**
 * Bloco de um item, pensado para o dono bater o olho:
 *
 *   *Camiseta Oversized Heavy*
 *   Cor: Carvão · Tamanho: M · Qtd: 2
 *   R$ 129,90 cada (de R$ 159,90) = *R$ 259,80*
 *   _Algodão pesado 240g, modelagem…_
 *   Foto e detalhes: https://…
 */
function itemBlock(item: WhatsAppOrder, index?: number): string {
  const title = `${index ? `${index}) ` : ""}*${plain(item.productName)}*`;
  const options = [
    item.color ? `Cor: ${plain(item.color)}` : null,
    item.size ? `Tamanho: ${plain(item.size)}` : null,
    `Qtd: ${item.quantity}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const promo =
    item.originalPrice && item.originalPrice > item.unitPrice ? ` (de ${formatBRL(item.originalPrice)})` : "";
  const price = `${formatBRL(item.unitPrice)} cada${promo} = *${formatBRL(item.unitPrice * item.quantity)}*`;
  const description = summary(item.description);

  return [
    title,
    options,
    price,
    description ? `_${description}_` : null,
    item.productUrl ? `Foto e detalhes: ${item.productUrl}` : null,
    item.productUrl && item.simulatedColor
      ? `(a foto do link mostra a cor original; a cor pedida é ${plain(item.color ?? "")})`
      : null,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

const CLOSING = "Podem confirmar a disponibilidade e combinar o pagamento?";

export function buildOrderMessage(order: WhatsAppOrder): string {
  return ["Olá! Quero fazer este pedido pelo catálogo:", "", itemBlock(order), "", CLOSING].join("\n");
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

/** Pedido da sacola: um bloco por item e o total geral em destaque. */
export function buildCartMessage(cart: WhatsAppCart): string {
  const name = plain(cart.customerName ?? "");
  const note = plain(cart.note ?? "");
  const total = cart.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return [
    `*NOVO PEDIDO* (${count} ${count === 1 ? "peça" : "peças"})`,
    name ? `Cliente: ${name}` : null,
    "",
    cart.items.map((item, index) => itemBlock(item, index + 1)).join("\n\n"),
    "",
    `*TOTAL DO PEDIDO: ${formatBRL(total)}*`,
    note ? `Observação: ${note}` : null,
    "",
    CLOSING,
  ]
    .filter((line) => line !== null)
    .join("\n");
}
