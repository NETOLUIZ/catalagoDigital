import type {
  AdminSummary,
  AuthUser,
  Order,
  Product,
  StorePublic,
  SuperStoreSummary,
} from "./types";

/**
 * Fotos reais do Unsplash (licença Unsplash, uso livre) só pra visualizar o
 * catálogo com produtos de verdade enquanto a loja não tem fotos próprias.
 * Trocar pelas fotos reais da loja quando o upload (Etapa 6) estiver pronto.
 */
const UNSPLASH = {
  tshirtPreto:
    "https://images.unsplash.com/photo-1696086152513-c74dc1d4b135?auto=format&fit=crop&w=1200&q=80",
  cargoPants:
    "https://images.unsplash.com/photo-1758267928064-f159a683385d?auto=format&fit=crop&w=1200&q=80",
  truckerCap:
    "https://images.unsplash.com/photo-1519079754742-f83afaef6d35?auto=format&fit=crop&w=1200&q=80",
  hoodie:
    "https://images.unsplash.com/photo-1565432294806-6502c514d4e4?auto=format&fit=crop&w=1200&q=80",
  linenShirt:
    "https://images.unsplash.com/photo-1713881587420-113c1c43e28a?auto=format&fit=crop&w=1200&q=80",
  trousers:
    "https://images.unsplash.com/photo-1784817552852-f22ae5d73def?auto=format&fit=crop&w=1200&q=80",
};

const streetProducts: Product[] = [
  {
    id: "p-street-1",
    name: "Camiseta Oversized Lima",
    description:
      "Camiseta oversized de algodão pesado 240g, estampa frontal e corte reto — a base do look street.",
    price: 119.9,
    category: "Camisetas",
    kind: "SHIRT",
    imageUrl: UNSPLASH.tshirtPreto,
    active: true,
    sizes: ["P", "M", "G", "GG"],
    colors: [
      { name: "Preto", hex: "#111111", imageUrl: null },
      { name: "Verde Limão", hex: "#a3e635", imageUrl: null },
    ],
  },
  {
    id: "p-street-2",
    name: "Calça Cargo Urban",
    description:
      "Calça cargo em sarja resistente, bolsos laterais utilitários e cordão de ajuste no tornozelo.",
    price: 189.9,
    category: "Calças",
    kind: "PANTS",
    imageUrl: UNSPLASH.cargoPants,
    active: true,
    sizes: ["38", "40", "42", "44"],
    colors: [
      { name: "Preto", hex: "#111111", imageUrl: null },
      { name: "Caqui", hex: "#8a8560", imageUrl: null },
    ],
  },
  {
    id: "p-street-3",
    name: "Boné Trucker Street",
    description: "Boné trucker com tela respirável nas laterais e aba curva pré-moldada.",
    price: 79.9,
    category: "Acessórios",
    kind: "CAP",
    imageUrl: UNSPLASH.truckerCap,
    active: true,
    sizes: ["Único"],
    colors: [
      { name: "Preto", hex: "#111111", imageUrl: null },
      { name: "Branco", hex: "#f5f5f4", imageUrl: null },
    ],
  },
  {
    id: "p-street-4",
    name: "Moletom Esgotado",
    description: "Moletom canguru felpado por dentro, gola alta e bolso frontal duplo.",
    price: 159.9,
    category: "Moletons",
    kind: "GENERIC",
    imageUrl: UNSPLASH.hoodie,
    active: false,
    sizes: ["M", "G"],
    colors: [{ name: "Preto", hex: "#111111", imageUrl: null }],
  },
];

const refinedProducts: Product[] = [
  {
    id: "p-refined-1",
    name: "Camisa Linho Essential",
    description:
      "Camisa 100% linho com caimento refinado, botões de madrepérola e acabamento artesanal nas costuras.",
    price: 249.9,
    category: "Camisas",
    kind: "SHIRT",
    imageUrl: UNSPLASH.linenShirt,
    active: true,
    sizes: ["P", "M", "G"],
    colors: [
      { name: "Marfim", hex: "#f0e6d2", imageUrl: null },
      { name: "Dourado", hex: "#b8902f", imageUrl: null },
    ],
  },
  {
    id: "p-refined-2",
    name: "Calça Alfaiataria Clássica",
    description:
      "Calça de alfaiataria em tecido nobre com forro interno e caimento reto — atemporal, do escritório ao jantar.",
    price: 329.9,
    category: "Calças",
    kind: "PANTS",
    imageUrl: UNSPLASH.trousers,
    active: true,
    sizes: ["38", "40", "42"],
    colors: [{ name: "Grafite", hex: "#2f2b26", imageUrl: null }],
  },
];

interface MockStoreEntry {
  store: StorePublic;
  orders: Order[];
  summary: AdminSummary;
  owner: AuthUser;
}

export const mockStores: Record<string, MockStoreEntry> = {
  demo: {
    store: {
      slug: "demo",
      name: "Street Supply Co.",
      tagline: "Streetwear autêntico direto da fábrica pra você",
      theme: "STREET",
      whatsapp: "5511999999999",
      products: streetProducts,
    },
    orders: [
      {
        id: "o-1",
        customerName: "João Pedro",
        note: "Entregar depois das 18h",
        status: "NOVO",
        total: 199.8,
        items: [
          {
            productId: "p-street-1",
            productName: "Camiseta Oversized Lima",
            size: "M",
            color: "Verde Limão",
            qty: 1,
            unitPrice: 119.9,
          },
          {
            productId: "p-street-3",
            productName: "Boné Trucker Street",
            size: "Único",
            color: "Preto",
            qty: 1,
            unitPrice: 79.9,
          },
        ],
        createdAt: new Date().toISOString(),
      },
    ],
    summary: {
      newOrders: 1,
      ordersLast30Days: 24,
      revenueLast30Days: 4280.5,
      activeProducts: 3,
    },
    owner: { id: "u-demo", email: "dono@streetsupply.com", role: "OWNER", storeId: "demo" },
  },
  refined: {
    store: {
      slug: "refined",
      name: "Atelier Lumière",
      tagline: "Peças atemporais, feitas pra durar",
      theme: "REFINED",
      whatsapp: "5511988888888",
      products: refinedProducts,
    },
    orders: [],
    summary: {
      newOrders: 0,
      ordersLast30Days: 6,
      revenueLast30Days: 1899.4,
      activeProducts: 2,
    },
    owner: { id: "u-refined", email: "dono@atelierlumiere.com", role: "OWNER", storeId: "refined" },
  },
};

export const mockSuperStores: SuperStoreSummary[] = [
  {
    id: "demo",
    slug: "demo",
    name: "Street Supply Co.",
    whatsapp: "5511999999999",
    theme: "STREET",
    active: true,
    ownerEmail: "dono@streetsupply.com",
  },
  {
    id: "refined",
    slug: "refined",
    name: "Atelier Lumière",
    whatsapp: "5511988888888",
    theme: "REFINED",
    active: true,
    ownerEmail: "dono@atelierlumiere.com",
  },
];
