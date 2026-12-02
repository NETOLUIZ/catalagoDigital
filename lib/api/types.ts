export type ProductKind = "SHIRT" | "PANTS" | "CAP" | "GENERIC";

export type StoreTheme = "STREET" | "REFINED";

export interface ProductColor {
  name: string;
  hex: string;
  imageUrl: string | null;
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
}

export interface StorePublic {
  slug: string;
  name: string;
  tagline: string;
  theme: StoreTheme;
  whatsapp: string | null;
  products: Product[];
}

export interface Store {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  whatsapp: string | null;
  theme: StoreTheme;
}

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

export interface SuperStoreSummary {
  id: string;
  slug: string;
  name: string;
  whatsapp: string | null;
  theme: StoreTheme;
  active: boolean;
  ownerEmail: string;
}
