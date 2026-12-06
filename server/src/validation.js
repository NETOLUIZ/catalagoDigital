import { z } from "zod";

const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

/** Caminho de arquivo enviado (/uploads/...) ou URL http(s). */
const assetUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v.startsWith("/uploads/") || /^https?:\/\//.test(v), "URL de imagem inválida");

const money = z.coerce.number().min(0).max(1_000_000);

export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Nome muito curto").max(120),
    description: z.string().trim().max(2000).default(""),
    category: z.string().trim().min(1, "Informe a categoria").max(60),
    kind: z.enum(["SHIRT", "PANTS", "CAP", "GENERIC"]).default("GENERIC"),
    price: money.refine((v) => v > 0, "Preço deve ser maior que zero"),
    promoPrice: money.nullish().transform((v) => v ?? null),
    imageUrl: assetUrl.nullish().transform((v) => v ?? null),
    images: z.array(assetUrl).max(10).default([]),
    maskUrl: assetUrl.nullish().transform((v) => v ?? null),
    sizes: z.array(z.string().trim().min(1).max(20)).max(30).default([]),
    colors: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(40),
          hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida"),
          imageUrl: assetUrl.nullish().transform((v) => v ?? null),
        })
      )
      .max(30)
      .default([]),
    unavailableVariants: z
      .array(z.object({ color: z.string().max(40), size: z.string().max(20) }))
      .max(900)
      .default([]),
    trackStock: z.boolean().default(false),
    stock: z
      .array(
        z.object({
          color: z.string().max(40),
          size: z.string().max(20),
          qty: z.coerce.number().int("Estoque em número inteiro").min(0, "Estoque não pode ser negativo").max(99_999),
        })
      )
      .max(900)
      .default([]),
    featured: z.boolean().default(false),
    isNew: z.boolean().default(false),
    available: z.boolean().default(true),
    active: z.boolean().default(true),
  })
  .refine((p) => p.promoPrice == null || p.promoPrice < p.price, {
    message: "Preço promocional precisa ser menor que o preço",
    path: ["promoPrice"],
  })
  .refine((p) => new Set(p.colors.map((c) => c.name.toLowerCase())).size === p.colors.length, {
    message: "Há cores com nome repetido",
    path: ["colors"],
  });

/** Dono da loja edita dados e contato; visual (tema, cores, fonte) é do super admin. */
export const storeSchema = z.object({
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(200).default(""),
  whatsapp: z
    .string()
    .nullish()
    .transform((v) => (v ? v.replace(/\D/g, "") : null))
    .refine((v) => v == null || (v.length >= 12 && v.length <= 13), {
      message: "WhatsApp com DDI e DDD, ex.: 55 85 99999-9999",
    }),
  instagram: optionalText(60).transform((v) => (v ? v.replace(/^@/, "") : null)),
  address: optionalText(300),
  businessInfo: optionalText(500),
  logoUrl: assetUrl.nullish().transform((v) => v ?? null),
});

export const bannerSchema = z.object({
  placement: z.enum(["HERO", "EDITORIAL"]),
  title: z.string().trim().min(1).max(80),
  description: optionalText(240),
  eyebrow: optionalText(40),
  imageUrl: assetUrl,
  ctaLabel: optionalText(30),
  // Vai para um href da vitrine: só âncora, caminho interno ou http(s) — nunca javascript:.
  link: optionalText(500).refine((v) => v == null || /^(#|\/(?!\/)|https?:\/\/)/.test(v), {
    message: "Link deve começar com #, / ou https://",
  }),
  order: z.coerce.number().int().min(0).max(9999).default(0),
  active: z.boolean().default(true),
});

export const FONT_KEYS = ["archivo", "bebas", "playfair", "cormorant", "montserrat", "syne"];

const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida")
  .transform((v) => v.toLowerCase());

export const brandSchema = z.object({
  theme: z.enum(["STREET", "REFINED", "URBAN"]),
  color60: hex.nullable(),
  color30: hex.nullable(),
  color10: hex.nullable(),
  fontKey: z.enum(FONT_KEYS).nullable(),
});

/** Valida o body; em caso de erro responde 400 com a primeira mensagem. */
export function parseBody(schema, req, res) {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    res.status(400).json({ error: issue.message, field: issue.path.join(".") });
    return null;
  }
  return result.data;
}
