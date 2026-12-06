/** Converte registros do Prisma no formato que o front espera (lib/api/types.ts). */

const num = (value) => (value == null ? null : Number(value));

/** Painel: tudo, inclusive as quantidades. */
export function toProduct(p) {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    category: p.category,
    kind: p.kind,
    price: num(p.price),
    promoPrice: num(p.promoPrice),
    imageUrl: p.imageUrl,
    images: p.images,
    maskUrl: p.maskUrl,
    sizes: p.sizes,
    colors: p.colors,
    unavailableVariants: p.unavailableVariants,
    featured: p.featured,
    isNew: p.isNew,
    available: p.available,
    active: p.active,
    trackStock: p.trackStock,
    stock: p.stock,
  };
}

/** Vitrine: quantidade é só do painel; o cliente vê apenas disponível ou esgotado. */
export function toPublicProduct(p) {
  const { stock, trackStock, ...product } = toProduct(p);
  if (!trackStock) return product;
  const total = stock.reduce((sum, s) => sum + s.qty, 0);
  return { ...product, available: product.available && total > 0 };
}

export function toBanner(b) {
  return {
    id: b.id,
    placement: b.placement,
    title: b.title,
    description: b.description,
    eyebrow: b.eyebrow,
    imageUrl: b.imageUrl,
    ctaLabel: b.ctaLabel,
    link: b.link,
    order: b.order,
    active: b.active,
  };
}

export function toStore(s) {
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    tagline: s.tagline,
    theme: s.theme,
    whatsapp: s.whatsapp,
    instagram: s.instagram,
    address: s.address,
    businessInfo: s.businessInfo,
    logoUrl: s.logoUrl,
    brand: { color60: s.color60, color30: s.color30, color10: s.color10, fontKey: s.fontKey },
  };
}
