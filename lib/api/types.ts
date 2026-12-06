import type { Brand } from "@/lib/brand";

export type ProductKind = "SHIRT" | "PANTS" | "CAP" | "GENERIC";

export type StoreTheme = "STREET" | "REFINED" | "URBAN";

export interface ProductColor {
  name: string;
  hex: string;
  imageUrl: string | null;
}

/** Combinação cor + tamanho sem estoque. */
export interface UnavailableVariant {
  color: string;
  size: string;
}

/** Quantidade de uma combinação; cor ou tamanho "" quando o produto não tem essa opção. */
export interface StockEntry {
  color: string;
  size: string;
  qty: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  kind: ProductKind;
  imageUrl: string | null;
  active: boolean;
  sizes: string[];
  colors: ProductColor[];
  /** Preço promocional; quando menor que `price`, vira o preço cobrado. */
  promoPrice?: number | null;
  /** Fotos extras além de `imageUrl`. */
  images?: string[];
  /**
   * Recorte da peça (PNG com fundo transparente) alinhado à foto principal.
   * Cores sem foto própria são simuladas tingindo a foto principal dentro dele.
   */
  maskUrl?: string | null;
  /** Destaques aparecem primeiro na vitrine. */
  featured?: boolean;
  /** Mostra a etiqueta de lançamento. */
  isNew?: boolean;
  /** false = produto esgotado (nenhuma combinação disponível). Padrão: true. */
  available?: boolean;
  unavailableVariants?: UnavailableVariant[];
  /** Painel: quantidade por combinação ligada. */
  trackStock?: boolean;
  /** Painel: quantidades (a vitrine não recebe). */
  stock?: StockEntry[];
}

export type BannerPlacement = "HERO" | "EDITORIAL";

/** Banner administrável: HERO entra no carrossel, EDITORIAL entre as grades. */
export interface Banner {
  id: string;
  placement: BannerPlacement;
  title: string;
  description: string | null;
  /** Etiqueta curta acima do título (ex.: "SS26 · DROP 03"). */
  eyebrow: string | null;
  imageUrl: string;
  ctaLabel: string | null;
  link: string | null;
  order: number;
  active: boolean;
}

export interface StorePublic {
  slug: string;
  name: string;
  tagline: string;
  theme: StoreTheme;
  whatsapp: string | null;
  products: Product[];
  banners?: Banner[];
  logoUrl?: string | null;
  /** Usuário do Instagram, sem @. */
  instagram?: string | null;
  address?: string | null;
  /** Texto livre do rodapé: horário, CNPJ etc. */
  businessInfo?: string | null;
  /** Cores 60/30/10 e fonte, definidas pelo super admin. */
  brand?: Brand | null;
}

export interface Store {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  whatsapp: string | null;
  theme: StoreTheme;
  instagram?: string | null;
  address?: string | null;
  businessInfo?: string | null;
  logoUrl?: string | null;
  brand?: Brand | null;
}

/** O dono edita os dados; tema, cores e fonte ficam com o super admin. */
export type StoreInput = Omit<Store, "id" | "slug" | "theme" | "brand">;
export type ProductInput = Omit<Product, "id">;
export type BannerInput = Omit<Banner, "id">;

export interface OrderItemInput {
  productId: string;
  size: string;
  color: string;
  qty: number;
}

export interface CreateOrderInput {
  customerName: string;
  note?: string;
  items: OrderItemInput[];
}

export interface CreateOrderResult {
  orderId: string;
  total: number;
  whatsappUrl: string;
}

export type OrderStatus = "NOVO" | "CONFIRMADO" | "CONCLUIDO" | "CANCELADO";

export interface OrderItem {
  productId: string;
  productName: string;
  size: string;
  color: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerName: string;
  note: string | null;
  status: OrderStatus;
  total: number;
  items: OrderItem[];
  createdAt: string;
}

export interface AdminSummary {
  newOrders: number;
  ordersLast30Days: number;
  revenueLast30Days: number;
  activeProducts: number;
}

export type UserRole = "OWNER" | "SUPER";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  storeId: string | null;
}

export interface LoginResult {
  token: string;
  user: AuthUser;
}

export type InvoiceStatus = "PENDING" | "PAID" | "CANCELED";

/** Cobrança da assinatura (Korentech → loja). */
export interface Invoice {
  id: string;
  description: string;
  amount: number;
  /** "AAAA-MM-DD" */
  dueDate: string;
  status: InvoiceStatus;
  /** Pendente e vencida (calculado no servidor, fuso de Brasília). */
  overdue: boolean;
  paidAt: string | null;
}

export interface InvoicePix {
  /** Pix copia e cola */
  payload: string;
  /** QR Code em data URL (PNG) */
  qrDataUrl: string;
  receiver: string;
}

export interface SuperStoreSummary {
  id: string;
  slug: string;
  name: string;
  whatsapp: string | null;
  theme: StoreTheme;
  active: boolean;
  ownerEmail: string | null;
  brand?: Brand | null;
  overdueCount?: number;
  nextInvoice?: Invoice | null;
  createdAt?: string;
}

export interface SuperStoreDetail extends SuperStoreSummary {
  invoices: Invoice[];
}

export interface PlatformSettings {
  pixKey: string | null;
  pixName: string | null;
  pixCity: string | null;
}
