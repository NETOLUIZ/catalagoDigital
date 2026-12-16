export const RESERVED_SLUGS = new Set(["painel", "super", "api", "uploads", "login", "admin", "cadastro", "privacidade", "_next"]);

/** "Loja da Ana & Cia" → "loja-da-ana-cia". */
export function slugify(name) {
  const slug = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 34)
    .replace(/-+$/, "");
  return slug.length >= 3 ? slug : "loja";
}
