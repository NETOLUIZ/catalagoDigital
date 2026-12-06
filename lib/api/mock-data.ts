import type {
  AdminSummary,
  Banner,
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


/** Mesmas fotos em corte panorâmico para os banners. */
const wide = (url: string) => url.replace("w=1200", "w=1800");

const urbanProducts: Product[] = [
  {
    id: "p-urban-1",
    name: "Camiseta Oversized Heavy",
    description:
      "Algodão pesado 240g, modelagem oversized com ombro caído e gola canelada reforçada.",
    price: 129.9,
    category: "Camisetas",
    kind: "SHIRT",
    imageUrl: UNSPLASH.tshirtPreto,
    active: true,
    featured: true,
    isNew: true,
    sizes: ["P", "M", "G", "GG", "XG"],
    colors: [
      { name: "Carvão", hex: "#171714", imageUrl: null },
      { name: "Creme", hex: "#f5f2e8", imageUrl: null },
      { name: "Terracota", hex: "#b74428", imageUrl: null },
    ],
    unavailableVariants: [
      { color: "Terracota", size: "XG" },
      { color: "Creme", size: "P" },
    ],
  },
  {
    id: "p-urban-2",
    name: "Calça Cargo Utility",
    description:
      "Sarja resistente com bolsos utilitários laterais e cordão de ajuste no tornozelo.",
    price: 239.9,
    promoPrice: 189.9,
    category: "Calças",
    kind: "PANTS",
    imageUrl: UNSPLASH.cargoPants,
    active: true,
    featured: true,
    sizes: ["38", "40", "42", "44", "46"],
    colors: [
      { name: "Espresso", hex: "#39271e", imageUrl: null },
      { name: "Areia", hex: "#dad3c5", imageUrl: null },
    ],
    unavailableVariants: [{ color: "Areia", size: "46" }],
  },
  {
    id: "p-urban-3",
    name: "Moletom Canguru Felpado",
    description: "Felpado por dentro, capuz forrado e bolso canguru frontal.",
    price: 279.9,
    category: "Moletons",
    kind: "GENERIC",
    imageUrl: UNSPLASH.hoodie,
    active: true,
    isNew: true,
    sizes: ["P", "M", "G", "GG"],
    colors: [
      { name: "Carvão", hex: "#171714", imageUrl: null },
      { name: "Cinza Quente", hex: "#82796d", imageUrl: null },
    ],
  },
  {
    id: "p-urban-4",
    name: "Camisa Linho Relaxed",
    description: "Linho leve com caimento solto, gola italiana e barra reta para usar por fora.",
    price: 259.9,
    promoPrice: 219.9,
    category: "Camisas",
    kind: "SHIRT",
    imageUrl: UNSPLASH.linenShirt,
    active: true,
    sizes: ["P", "M", "G"],
    colors: [
      { name: "Creme", hex: "#f5f2e8", imageUrl: null },
      { name: "Areia", hex: "#eae5d8", imageUrl: null },
      { name: "Espresso", hex: "#39271e", imageUrl: null },
      { name: "Oliva", hex: "#5b5a3c", imageUrl: null },
      { name: "Carvão", hex: "#171714", imageUrl: null },
    ],
  },
  {
    id: "p-urban-5",
    name: "Calça Wide Leg Alfaiataria",
    description: "Cintura alta, pregas frontais e perna ampla em tecido com caimento fluido.",
    price: 299.9,
    category: "Calças",
    kind: "PANTS",
    imageUrl: UNSPLASH.trousers,
    active: true,
    sizes: ["36", "38", "40", "42"],
    colors: [{ name: "Carvão", hex: "#171714", imageUrl: null }],
  },
  {
    id: "p-urban-6",
    name: "Boné Six Panel",
    description: "Seis gomos em sarja, aba curva e fecho regulável em metal.",
    price: 99.9,
    category: "Acessórios",
    kind: "CAP",
    imageUrl: UNSPLASH.truckerCap,
    active: true,
    available: false,
    sizes: [],
    colors: [{ name: "Carvão", hex: "#171714", imageUrl: null }],
  },
  {
    id: "p-urban-7",
    name: "Moletom Inativo",
    description: "Produto desativado no painel — não deve aparecer na vitrine.",
    price: 199.9,
    category: "Moletons",
    kind: "GENERIC",
    imageUrl: UNSPLASH.hoodie,
    active: false,
    sizes: ["M"],
    colors: [{ name: "Carvão", hex: "#171714", imageUrl: null }],
  },
];

const urbanBanners: Banner[] = [
  {
    id: "b-hero-1",
    placement: "HERO",
    title: "New Release",
    description: "Algodão pesado, modelagem ampla. O drop de verão chegou.",
    eyebrow: "SS26 · Drop 03",
    imageUrl: wide(UNSPLASH.tshirtPreto),
    ctaLabel: "Explorar coleção",
    link: "#catalogo",
    order: 1,
    active: true,
  },
  {
    id: "b-hero-2",
    placement: "HERO",
    title: "Utility Season",
    description: "Cargo em sarja com até 20% off por tempo limitado.",
    eyebrow: "Promo · Calças",
    imageUrl: wide(UNSPLASH.cargoPants),
    ctaLabel: "Ver calças",
    link: "#catalogo",
    order: 2,
    active: true,
  },
  {
    id: "b-hero-3",
    placement: "HERO",
    title: "Banner desativado",
    description: null,
    eyebrow: null,
    imageUrl: wide(UNSPLASH.hoodie),
    ctaLabel: null,
    link: null,
    order: 3,
    active: false,
  },
  {
    id: "b-hero-4",
    placement: "HERO",
    title: "Beyond the Basic",
    description: "Linho e alfaiataria para quem veste o básico com intenção.",
    eyebrow: "Editorial",
    imageUrl: wide(UNSPLASH.linenShirt),
    ctaLabel: null,
    link: "#catalogo",
    order: 4,
    active: true,
  },
  {
    id: "b-ed-1",
    placement: "EDITORIAL",
    title: "Street Culture",
    description: "Peças pensadas para a rua: tecidos resistentes, cortes amplos e zero excesso.",
    eyebrow: "Capítulo 01",
    imageUrl: wide(UNSPLASH.hoodie),
    ctaLabel: "Ver a coleção",
    link: "#catalogo",
    order: 1,
    active: true,
  },
  {
    id: "b-ed-2",
    placement: "EDITORIAL",
    title: "Summer Collection",
    description: "Linho, tons de areia e caimento solto para os dias longos.",
    eyebrow: "Capítulo 02",
    imageUrl: wide(UNSPLASH.trousers),
    ctaLabel: null,
    link: "#catalogo",
    order: 2,
    active: true,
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
      name: "Korentech Urban",
      tagline: "Streetwear com olhar editorial. Escolha a peça e finalize pelo WhatsApp.",
      theme: "URBAN",
      // Número de exemplo do mock; em produção vem da configuração da loja no painel.
      whatsapp: "5585921450140",
      products: urbanProducts,
      banners: urbanBanners,
      instagram: "korentech",
      address: null,
      businessInfo: "Atendimento de segunda a sábado, das 9h às 18h.",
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
    owner: { id: "u-demo", email: "dono@urban.demo", role: "OWNER", storeId: "demo" },
  },
  street: {
    store: {
      slug: "street",
      name: "Street Supply Co.",
      tagline: "Streetwear autêntico direto da fábrica pra você",
      theme: "STREET",
      whatsapp: "5511999999999",
      products: streetProducts,
    },
    orders: [],
    summary: {
      newOrders: 0,
      ordersLast30Days: 0,
      revenueLast30Days: 0,
      activeProducts: 3,
    },
    owner: { id: "u-street", email: "dono@street.demo", role: "OWNER", storeId: "street" },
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
    name: "Korentech Urban",
    whatsapp: "5585921450140",
    theme: "URBAN",
    active: true,
    ownerEmail: "dono@urban.demo",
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
