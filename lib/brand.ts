/**
 * Identidade visual por loja (tenant): regra 60/30/10 + fonte dos títulos.
 *   60% → fundo da vitrine
 *   30% → estrutura: cabeçalho, títulos, botões, rodapé
 *   10% → destaque: etiquetas, promoções, preço promocional
 * As demais cores (fundo dos produtos, bordas, texto) são derivadas dessas três.
 */

export interface Brand {
  color60: string | null;
  color30: string | null;
  color10: string | null;
  fontKey: FontKey | null;
}

export const DEFAULT_BRAND = { color60: "#f5f2e8", color30: "#39271e", color10: "#b74428" } as const;

export type FontKey = "archivo" | "bebas" | "playfair" | "cormorant" | "montserrat" | "syne";

export interface FontOption {
  key: FontKey;
  label: string;
  /** Para que tipo de loja combina. */
  mood: string;
  /** Variável CSS criada pelo next/font em app/layout.tsx */
  cssVar: string;
}

export const FONTS: FontOption[] = [
  { key: "archivo", label: "Archivo Black", mood: "Streetwear, editorial urbano", cssVar: "--font-urban-display" },
  { key: "bebas", label: "Bebas Neue", mood: "Esportivo, tênis, moda masculina", cssVar: "--font-brand-bebas" },
  { key: "montserrat", label: "Montserrat", mood: "Moderno e versátil, moda casual", cssVar: "--font-brand-montserrat" },
  { key: "syne", label: "Syne", mood: "Conceitual, marcas autorais", cssVar: "--font-brand-syne" },
  { key: "playfair", label: "Playfair Display", mood: "Luxo, relógios, alfaiataria", cssVar: "--font-refined-display" },
  { key: "cormorant", label: "Cormorant Garamond", mood: "Feminino elegante, joias, noivas", cssVar: "--font-brand-cormorant" },
];

export const fontByKey = (key: string | null | undefined) => FONTS.find((f) => f.key === key) ?? FONTS[0];

/** Leque de cores para escolher, agrupado. */
export const SWATCHES: { group: string; colors: { name: string; hex: string }[] }[] = [
  {
    group: "Claros",
    colors: [
      { name: "Branco", hex: "#ffffff" },
      { name: "Off-white", hex: "#faf8f3" },
      { name: "Creme", hex: "#f5f2e8" },
      { name: "Areia", hex: "#eae5d8" },
      { name: "Linho", hex: "#e8dfd0" },
      { name: "Rosa claro", hex: "#f4e4e1" },
      { name: "Gelo", hex: "#eef1f3" },
      { name: "Sálvia clara", hex: "#e3e8df" },
    ],
  },
  {
    group: "Escuros",
    colors: [
      { name: "Preto", hex: "#111111" },
      { name: "Carvão", hex: "#171714" },
      { name: "Espresso", hex: "#39271e" },
      { name: "Grafite", hex: "#2f3133" },
      { name: "Marinho", hex: "#1f2a44" },
      { name: "Vinho", hex: "#5a1f2b" },
      { name: "Verde floresta", hex: "#1f3a2e" },
      { name: "Chocolate", hex: "#4a2c21" },
    ],
  },
  {
    group: "Destaques",
    colors: [
      { name: "Terracota", hex: "#b74428" },
      { name: "Vermelho", hex: "#c62828" },
      { name: "Laranja queimado", hex: "#c2571a" },
      { name: "Mostarda", hex: "#b8860b" },
      { name: "Dourado", hex: "#a67c2e" },
      { name: "Oliva", hex: "#6b6b2e" },
      { name: "Azul royal", hex: "#2546b8" },
      { name: "Verde lima", hex: "#7cb518" },
      { name: "Rosa pink", hex: "#c2185b" },
      { name: "Lavanda", hex: "#7b5ea7" },
    ],
  },
];

/** Combinações prontas (60 / 30 / 10). */
export const PRESETS: { name: string; color60: string; color30: string; color10: string; fontKey: FontKey }[] = [
  { name: "Urban editorial", color60: "#f5f2e8", color30: "#39271e", color10: "#b74428", fontKey: "archivo" },
  { name: "Street noir", color60: "#faf8f3", color30: "#111111", color10: "#c62828", fontKey: "bebas" },
  { name: "Alfaiataria", color60: "#eef1f3", color30: "#1f2a44", color10: "#a67c2e", fontKey: "playfair" },
  { name: "Boho terroso", color60: "#e8dfd0", color30: "#4a2c21", color10: "#6b6b2e", fontKey: "montserrat" },
  { name: "Feminino chic", color60: "#f4e4e1", color30: "#5a1f2b", color10: "#a67c2e", fontKey: "cormorant" },
  { name: "Esporte", color60: "#ffffff", color30: "#2f3133", color10: "#7cb518", fontKey: "bebas" },
];

// ---------- Cor ----------

function rgb(hex: string): [number, number, number] {
  const v = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number];
}

const toHex = (c: [number, number, number]) =>
  "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

/** Mistura `b` em `a` na proporção `t` (0..1). */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as [number, number, number]);
}

export function luminance(hex: string): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = rgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste WCAG (1 a 21). */
export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

/** Completa com o padrão e descarta valores fora do formato (o CSS é montado a partir daqui). */
export function resolveBrand(brand?: Partial<Brand> | null) {
  return {
    color60: isHex(brand?.color60) ? brand.color60 : DEFAULT_BRAND.color60,
    color30: isHex(brand?.color30) ? brand.color30 : DEFAULT_BRAND.color30,
    color10: isHex(brand?.color10) ? brand.color10 : DEFAULT_BRAND.color10,
    font: fontByKey(brand?.fontKey),
  };
}

/**
 * Variáveis do tema URBAN calculadas a partir das 3 cores.
 * Texto sobre o 60 vira quase-preto ou quase-branco conforme o fundo.
 */
export function brandTokens(brand?: Partial<Brand> | null): Record<string, string> {
  const { color60, color30, color10, font } = resolveBrand(brand);
  const darkBase = luminance(color60) < 0.2;
  const text = darkBase ? mix(color60, "#ffffff", 0.92) : mix(color30, "#000000", 0.55);
  const tokens: Record<string, string> = {
    "--urban-cream": color60,
    "--urban-espresso": color30,
    "--urban-terracota": color10,
    "--urban-sand": mix(color60, color30, darkBase ? 0.1 : 0.05),
    "--urban-line": mix(color60, color30, darkBase ? 0.25 : 0.15),
    "--urban-charcoal": text,
    "--urban-warm": mix(color60, text, 0.45),
    "--store-muted-fg": mix(color60, text, 0.68),
  };
  // Archivo já é a fonte padrão; redefinir a variável apontando para ela mesma criaria um ciclo.
  if (font.cssVar !== "--font-urban-display") tokens["--font-urban-display"] = `var(${font.cssVar})`;
  return tokens;
}

/** Bloco CSS com as variáveis da loja, para injetar na vitrine (cobre também os portais). */
export function brandCss(brand?: Partial<Brand> | null): string {
  const body = Object.entries(brandTokens(brand))
    .map(([k, v]) => `${k}:${v};`)
    .join("");
  return `[data-theme=urban]{${body}}`;
}

export interface ContrastCheck {
  label: string;
  ratio: number;
  /** AA: 4.5 texto comum, 3 texto grande/negrito */
  level: "ok" | "large-only" | "fail";
}

/** Pares que aparecem como texto na vitrine. */
export function brandChecks(brand?: Partial<Brand> | null): ContrastCheck[] {
  const { color60, color30, color10 } = resolveBrand(brand);
  const level = (r: number): ContrastCheck["level"] => (r >= 4.5 ? "ok" : r >= 3 ? "large-only" : "fail");
  return [
    { label: "Títulos e botões (30) sobre o fundo (60)", ratio: contrast(color30, color60) },
    { label: "Preço promocional e etiquetas (10) sobre o fundo (60)", ratio: contrast(color10, color60) },
  ].map((c) => ({ ...c, level: level(c.ratio) }));
}
