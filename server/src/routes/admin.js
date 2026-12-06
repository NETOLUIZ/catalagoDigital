import { Router } from "express";
import { prisma } from "../db.js";
import { requireOwner } from "../auth.js";
import { toBanner, toProduct, toStore } from "../serialize.js";
import { bannerSchema, parseBody, productSchema, storeSchema } from "../validation.js";
import { pixForInvoice, toInvoice } from "../billing.js";

/** Painel do dono. Toda consulta filtra por req.user.storeId (vem do token). */
export const adminRouter = Router();
adminRouter.use(requireOwner);

// ---------- Loja ----------

adminRouter.get("/store", async (req, res) => {
  const store = await prisma.store.findUnique({ where: { id: req.user.storeId } });
  if (!store) return res.status(404).json({ error: "Loja não encontrada" });
  res.json(toStore(store));
});

adminRouter.put("/store", async (req, res) => {
  const body = parseBody(storeSchema, req, res);
  if (!body) return;
  const store = await prisma.store.update({ where: { id: req.user.storeId }, data: body });
  res.json(toStore(store));
});

// ---------- Produtos ----------

/**
 * Remove combinações que apontam para cor/tamanho que não existe mais.
 * Com quantidade ligada, as combinações zeradas viram "sem estoque" (a vitrine já entende).
 */
function cleanVariants(data) {
  const colors = new Set(data.colors.map((c) => c.name));
  const sizes = new Set(data.sizes);
  const colorKeys = colors.size ? colors : new Set([""]);
  const sizeKeys = sizes.size ? sizes : new Set([""]);
  const stock = data.stock.filter((s) => colorKeys.has(s.color) && sizeKeys.has(s.size));

  if (data.trackStock) {
    const qty = (color, size) => stock.find((s) => s.color === color && s.size === size)?.qty ?? 0;
    const unavailableVariants = [];
    // Sem cor e sem tamanho, a combinação única zerada já deixa o produto esgotado (ver serialize).
    if (colors.size || sizes.size) {
      for (const color of colorKeys) for (const size of sizeKeys) if (qty(color, size) <= 0) unavailableVariants.push({ color, size });
    }
    return { ...data, stock, unavailableVariants };
  }

  return {
    ...data,
    stock,
    unavailableVariants: data.unavailableVariants.filter(
      (v) => colors.has(v.color) && sizes.has(v.size)
    ),
  };
}

async function findOwnProduct(req, res) {
  const product = await prisma.product.findFirst({
    where: { id: req.params.id, storeId: req.user.storeId },
  });
  if (!product) res.status(404).json({ error: "Produto não encontrado" });
  return product;
}

adminRouter.get("/products", async (req, res) => {
  const products = await prisma.product.findMany({
    where: { storeId: req.user.storeId },
    orderBy: { createdAt: "desc" },
  });
  res.json(products.map(toProduct));
});

adminRouter.get("/products/:id", async (req, res) => {
  const product = await findOwnProduct(req, res);
  if (product) res.json(toProduct(product));
});

adminRouter.post("/products", async (req, res) => {
  const body = parseBody(productSchema, req, res);
  if (!body) return;
  const product = await prisma.product.create({
    data: { ...cleanVariants(body), storeId: req.user.storeId },
  });
  res.status(201).json(toProduct(product));
});

adminRouter.put("/products/:id", async (req, res) => {
  const body = parseBody(productSchema, req, res);
  if (!body) return;
  if (!(await findOwnProduct(req, res))) return;
  const product = await prisma.product.update({
    where: { id: req.params.id },
    data: cleanVariants(body),
  });
  res.json(toProduct(product));
});

adminRouter.patch("/products/:id/active", async (req, res) => {
  if (typeof req.body?.active !== "boolean") {
    return res.status(400).json({ error: "Campo active deve ser true ou false" });
  }
  if (!(await findOwnProduct(req, res))) return;
  const product = await prisma.product.update({
    where: { id: req.params.id },
    data: { active: req.body.active },
  });
  res.json(toProduct(product));
});

adminRouter.delete("/products/:id", async (req, res) => {
  if (!(await findOwnProduct(req, res))) return;
  await prisma.product.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

// ---------- Banners ----------

async function findOwnBanner(req, res) {
  const banner = await prisma.banner.findFirst({
    where: { id: req.params.id, storeId: req.user.storeId },
  });
  if (!banner) res.status(404).json({ error: "Banner não encontrado" });
  return banner;
}

adminRouter.get("/banners", async (req, res) => {
  const banners = await prisma.banner.findMany({
    where: { storeId: req.user.storeId },
    orderBy: [{ placement: "asc" }, { order: "asc" }],
  });
  res.json(banners.map(toBanner));
});

adminRouter.post("/banners", async (req, res) => {
  const body = parseBody(bannerSchema, req, res);
  if (!body) return;
  const banner = await prisma.banner.create({ data: { ...body, storeId: req.user.storeId } });
  res.status(201).json(toBanner(banner));
});

adminRouter.put("/banners/:id", async (req, res) => {
  const body = parseBody(bannerSchema, req, res);
  if (!body) return;
  if (!(await findOwnBanner(req, res))) return;
  const banner = await prisma.banner.update({ where: { id: req.params.id }, data: body });
  res.json(toBanner(banner));
});

adminRouter.delete("/banners/:id", async (req, res) => {
  if (!(await findOwnBanner(req, res))) return;
  await prisma.banner.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

/** Reordena: recebe a lista de ids na nova ordem (só ids da própria loja são aceitos). */
adminRouter.put("/banners-order", async (req, res) => {
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
    return res.status(400).json({ error: "Envie ids: string[]" });
  }
  const own = await prisma.banner.findMany({
    where: { storeId: req.user.storeId, id: { in: ids } },
    select: { id: true },
  });
  if (own.length !== ids.length) return res.status(404).json({ error: "Banner não encontrado" });
  await prisma.$transaction(
    ids.map((id, index) => prisma.banner.update({ where: { id }, data: { order: index } }))
  );
  res.status(204).end();
});

// ---------- Pagamentos da assinatura ----------

adminRouter.get("/invoices", async (req, res) => {
  const invoices = await prisma.invoice.findMany({
    where: { storeId: req.user.storeId, status: { not: "CANCELED" } },
    orderBy: { dueDate: "asc" },
  });
  res.json(invoices.map(toInvoice));
});

/** Pix copia-e-cola + QR Code de uma cobrança pendente da própria loja. */
adminRouter.get("/invoices/:id/pix", async (req, res) => {
  const invoice = await prisma.invoice.findFirst({
    where: { id: req.params.id, storeId: req.user.storeId },
  });
  if (!invoice) return res.status(404).json({ error: "Cobrança não encontrada" });
  if (invoice.status !== "PENDING") return res.status(409).json({ error: "Essa cobrança não está em aberto" });
  const pix = await pixForInvoice(invoice);
  if (!pix) return res.status(503).json({ error: "Pagamento por Pix ainda não configurado. Fale com o suporte." });
  res.json(pix);
});
