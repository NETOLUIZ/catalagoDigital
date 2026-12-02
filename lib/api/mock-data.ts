import type {
  AdminSummary,
  AuthUser,
  Order,
  Product,
  StorePublic,
  SuperStoreSummary,
} from "./types";

const streetProducts: Product[] = [
  {
    id: "p-street-1",
    name: "Camiseta Oversized Lima",
    description: "Camiseta oversized de algodão pesado, estampa frontal e corte reto.",
    price: 119.9,
    category: "Camisetas",
    kind: "SHIRT",
    imageUrl: null,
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
    description: "Calça cargo com bolsos laterais e cordão de ajuste no tornozelo.",
    price: 189.9,
    category: "Calças",
    kind: "PANTS",
    imageUrl: null,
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
    description: "Boné trucker com tela respirável e aba curva.",
    price: 79.9,
    category: "Acessórios",
    kind: "CAP",
    imageUrl: null,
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
    description: "Moletom canguru felpado.",
    price: 159.9,
    category: "Moletons",
    kind: "GENERIC",
    imageUrl: null,
    active: false,
    sizes: ["M", "G"],
    colors: [{ name: "Preto", hex: "#111111", imageUrl: null }],
  },
];

const refinedProducts: Product[] = [
  {
    id: "p-refined-1",
    name: "Camisa Linho Essential",
    description: "Camisa de linho com caimento refinado e botões de madrepérola.",
    price: 249.9,
    category: "Camisas",
    kind: "SHIRT",
    imageUrl: null,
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
    description: "Calça de alfaiataria em tecido nobre com forro interno.",
    price: 329.9,
    category: "Calças",
    kind: "PANTS",
    imageUrl: null,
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
