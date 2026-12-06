/**
 * Loja demo para desenvolvimento: dono + produtos + banners.
 * Idempotente: apaga e recria os produtos/banners da loja "demo".
 * Fotos: Unsplash (licença livre) só para visualizar.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const superEmail = process.env.SUPER_ADMIN_EMAIL;
const superPassword = process.env.SUPER_ADMIN_PASSWORD;
if (!superEmail || !superPassword || superPassword.length < 12) {
  throw new Error("Defina SUPER_ADMIN_EMAIL e SUPER_ADMIN_PASSWORD (12+ caracteres) no server/.env");
}

const email = process.env.SEED_OWNER_EMAIL;
const password = process.env.SEED_OWNER_PASSWORD;
if (!email || !password || password.length < 8) {
  throw new Error("Defina SEED_OWNER_EMAIL e SEED_OWNER_PASSWORD (8+ caracteres) no server/.env");
}

const U = (id, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
const IMG = {
  tshirt: "1696086152513-c74dc1d4b135",
  cargo: "1758267928064-f159a683385d",
  cap: "1519079754742-f83afaef6d35",
  hoodie: "1565432294806-6502c514d4e4",
  linen: "1713881587420-113c1c43e28a",
  trousers: "1784817552852-f22ae5d73def",
};

const products = [
  {
    name: "Camiseta Oversized Heavy",
    description: "Algodão pesado 240g, modelagem oversized com ombro caído e gola canelada reforçada.",
    category: "Camisetas", kind: "SHIRT", price: 129.9, imageUrl: U(IMG.tshirt),
    featured: true, isNew: true, sizes: ["P", "M", "G", "GG", "XG"],
    colors: [
      { name: "Carvão", hex: "#171714", imageUrl: null },
      { name: "Creme", hex: "#f5f2e8", imageUrl: null },
      { name: "Terracota", hex: "#b74428", imageUrl: null },
    ],
    unavailableVariants: [{ color: "Terracota", size: "XG" }, { color: "Creme", size: "P" }],
  },
  {
    name: "Calça Cargo Utility",
    description: "Sarja resistente com bolsos utilitários laterais e cordão de ajuste no tornozelo.",
    category: "Calças", kind: "PANTS", price: 239.9, promoPrice: 189.9, imageUrl: U(IMG.cargo),
    featured: true, sizes: ["38", "40", "42", "44", "46"],
    colors: [
      { name: "Espresso", hex: "#39271e", imageUrl: null },
      { name: "Areia", hex: "#dad3c5", imageUrl: null },
    ],
    unavailableVariants: [{ color: "Areia", size: "46" }],
  },
  {
    name: "Moletom Canguru Felpado",
    description: "Felpado por dentro, capuz forrado e bolso canguru frontal.",
    category: "Moletons", kind: "GENERIC", price: 279.9, imageUrl: U(IMG.hoodie), isNew: true,
    sizes: ["P", "M", "G", "GG"],
    colors: [
      { name: "Carvão", hex: "#171714", imageUrl: null },
      { name: "Cinza Quente", hex: "#82796d", imageUrl: null },
    ],
  },
  {
    name: "Camisa Linho Relaxed",
    description: "Linho leve com caimento solto, gola italiana e barra reta para usar por fora.",
    category: "Camisas", kind: "SHIRT", price: 259.9, promoPrice: 219.9, imageUrl: U(IMG.linen),
    sizes: ["P", "M", "G"],
    colors: [
      { name: "Creme", hex: "#f5f2e8", imageUrl: null },
      { name: "Espresso", hex: "#39271e", imageUrl: null },
      { name: "Oliva", hex: "#5b5a3c", imageUrl: null },
    ],
  },
  {
    name: "Calça Wide Leg Alfaiataria",
    description: "Cintura alta, pregas frontais e perna ampla em tecido com caimento fluido.",
    category: "Calças", kind: "PANTS", price: 299.9, imageUrl: U(IMG.trousers),
    sizes: ["36", "38", "40", "42"], colors: [{ name: "Carvão", hex: "#171714", imageUrl: null }],
  },
  {
    name: "Boné Six Panel",
    description: "Seis gomos em sarja, aba curva e fecho regulável em metal.",
    category: "Acessórios", kind: "CAP", price: 99.9, imageUrl: U(IMG.cap), available: false,
    sizes: [], colors: [{ name: "Carvão", hex: "#171714", imageUrl: null }],
  },
];

const banners = [
  { placement: "HERO", title: "New Release", eyebrow: "SS26 · Drop 03",
    description: "Algodão pesado, modelagem ampla. O drop de verão chegou.",
    imageUrl: U(IMG.tshirt, 1800), ctaLabel: "Explorar coleção", link: "#catalogo", order: 0 },
  { placement: "HERO", title: "Utility Season", eyebrow: "Promo · Calças",
    description: "Cargo em sarja com até 20% off por tempo limitado.",
    imageUrl: U(IMG.cargo, 1800), ctaLabel: "Ver calças", link: "#catalogo", order: 1 },
  { placement: "EDITORIAL", title: "Street Culture", eyebrow: "Capítulo 01",
    description: "Peças pensadas para a rua: tecidos resistentes, cortes amplos e zero excesso.",
    imageUrl: U(IMG.hoodie, 1800), ctaLabel: "Ver a coleção", link: "#catalogo", order: 0 },
  { placement: "EDITORIAL", title: "Summer Collection", eyebrow: "Capítulo 02",
    description: "Linho, tons de areia e caimento solto para os dias longos.",
    imageUrl: U(IMG.trousers, 1800), link: "#catalogo", order: 1 },
];

const store = await prisma.store.upsert({
  where: { slug: "demo" },
  update: {},
  create: {
    slug: "demo",
    name: "Korentech Urban",
    tagline: "Streetwear com olhar editorial. Escolha a peça e finalize pelo WhatsApp.",
    theme: "URBAN",
    whatsapp: "5585921450140",
    instagram: "korentech",
    businessInfo: "Atendimento de segunda a sábado, das 9h às 18h.",
  },
});

await prisma.user.upsert({
  where: { email: email.toLowerCase() },
  update: { passwordHash: await bcrypt.hash(password, 12), storeId: store.id },
  create: { email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role: "OWNER", storeId: store.id },
});

await prisma.user.upsert({
  where: { email: superEmail.toLowerCase() },
  update: { passwordHash: await bcrypt.hash(superPassword, 12), role: "SUPER", storeId: null },
  create: { email: superEmail.toLowerCase(), passwordHash: await bcrypt.hash(superPassword, 12), role: "SUPER" },
});

await prisma.product.deleteMany({ where: { storeId: store.id } });
await prisma.banner.deleteMany({ where: { storeId: store.id } });
await prisma.product.createMany({ data: products.map((p) => ({ ...p, storeId: store.id })) });
await prisma.banner.createMany({ data: banners.map((b) => ({ ...b, storeId: store.id })) });

console.log(`Loja demo pronta: ${products.length} produtos, ${banners.length} banners. Login: ${email}`);
console.log(`Super admin: ${superEmail}`);
await prisma.$disconnect();
