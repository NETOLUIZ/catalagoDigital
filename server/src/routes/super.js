import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireSuper } from "../auth.js";
import { addMonths, dateOnly, getPixSettings, toInvoice, todayBR } from "../billing.js";
import { normalizePixKey } from "../pix.js";
import { toStore } from "../serialize.js";
import { RESERVED_SLUGS } from "../slug.js";
import { PLAN_DESCRIPTION, PLAN_PRICE } from "../subscription.js";
import { brandSchema, parseBody } from "../validation.js";

/** Painel da Korentech: lojas (clientes), cobranças e Pix de recebimento. */
export const superRouter = Router();
superRouter.use(requireSuper);

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Endereço só com letras minúsculas, números e hífen (ex.: loja-da-ana)")
  .min(3, "Endereço muito curto")
  .max(40)
  .refine((s) => !RESERVED_SLUGS.has(s), "Esse endereço é reservado");

const password = z.string().min(8, "Senha com pelo menos 8 caracteres").max(100);
const whatsapp = z
  .string()
  .nullish()
  .transform((v) => (v ? v.replace(/\D/g, "") : null))
  .refine((v) => v == null || (v.length >= 12 && v.length <= 13), "WhatsApp com DDI e DDD, ex.: 55 85 99999-9999");

const createStoreSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  theme: z.enum(["STREET", "REFINED", "URBAN"]).default("URBAN"),
  whatsapp,
  ownerEmail: z.string().trim().toLowerCase().email("E-mail inválido"),
  ownerPassword: password,
});

const updateStoreSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  active: z.boolean(),
  ownerEmail: z.string().trim().toLowerCase().email("E-mail inválido"),
});

const money = z.coerce.number().positive("Valor deve ser maior que zero").max(1_000_000);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida");

const invoicesSchema = z.object({
  description: z.string().trim().min(2).max(80),
  amount: money,
  firstDueDate: isoDate,
  months: z.coerce.number().int().min(1, "Mínimo 1").max(36, "Máximo 36 parcelas").default(1),
});

const monthLabel = (date) =>
  date.toLocaleDateString("pt-BR", { month: "short", year: "numeric", timeZone: "UTC" }).replace(".", "");

function summarize(store) {
  const today = todayBR();
  const pending = store.invoices.filter((i) => i.status === "PENDING").map(toInvoice);
  const next = pending.sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;
  return {
    ...toStore(store),
    active: store.active,
    ownerEmail: store.users.find((u) => u.role === "OWNER")?.email ?? null,
    overdueCount: pending.filter((i) => i.dueDate < today).length,
    nextInvoice: next,
    createdAt: store.createdAt.toISOString(),
  };
}

const storeInclude = { users: { select: { email: true, role: true } }, invoices: true };

/** Erro de chave única do Prisma → mensagem amigável. */
function uniqueError(err, res) {
  if (err?.code !== "P2002") throw err;
  const target = String(err.meta?.target ?? "");
  const msg = target.includes("slug") ? "Esse endereço já está em uso" : "Esse e-mail já tem conta";
  return res.status(409).json({ error: msg });
}

// ---------- Lojas ----------

superRouter.get("/stores", async (_req, res) => {
  const stores = await prisma.store.findMany({ include: storeInclude, orderBy: { createdAt: "desc" } });
  res.json(stores.map(summarize));
});

superRouter.post("/stores", async (req, res) => {
  const body = parseBody(createStoreSchema, req, res);
  if (!body) return;
  try {
    const store = await prisma.store.create({
      data: {
        name: body.name,
        slug: body.slug,
        theme: body.theme,
        whatsapp: body.whatsapp,
        users: {
          create: {
            email: body.ownerEmail,
            passwordHash: await bcrypt.hash(body.ownerPassword, 12),
            role: "OWNER",
          },
        },
      },
      include: storeInclude,
    });
    res.status(201).json(summarize(store));
  } catch (err) {
    uniqueError(err, res);
  }
});

superRouter.get("/stores/:id", async (req, res) => {
  const store = await prisma.store.findUnique({ where: { id: req.params.id }, include: storeInclude });
  if (!store) return res.status(404).json({ error: "Loja não encontrada" });
  const invoices = [...store.invoices].sort((a, b) => a.dueDate - b.dueDate).map(toInvoice);
  res.json({ ...summarize(store), invoices });
});

superRouter.put("/stores/:id", async (req, res) => {
  const body = parseBody(updateStoreSchema, req, res);
  if (!body) return;
  const store = await prisma.store.findUnique({ where: { id: req.params.id }, include: { users: true } });
  if (!store) return res.status(404).json({ error: "Loja não encontrada" });
  const owner = store.users.find((u) => u.role === "OWNER");
  try {
    await prisma.$transaction([
      prisma.store.update({
        where: { id: store.id },
        data: { name: body.name, slug: body.slug, active: body.active },
      }),
      ...(owner ? [prisma.user.update({ where: { id: owner.id }, data: { email: body.ownerEmail } })] : []),
    ]);
  } catch (err) {
    return uniqueError(err, res);
  }
  const updated = await prisma.store.findUnique({ where: { id: store.id }, include: storeInclude });
  res.json(summarize(updated));
});

superRouter.put("/stores/:id/owner-password", async (req, res) => {
  const body = parseBody(z.object({ password }), req, res);
  if (!body) return;
  const owner = await prisma.user.findFirst({ where: { storeId: req.params.id, role: "OWNER" } });
  if (!owner) return res.status(404).json({ error: "Loja sem dono cadastrado" });
  await prisma.user.update({
    where: { id: owner.id },
    data: { passwordHash: await bcrypt.hash(body.password, 12) },
  });
  res.status(204).end();
});

/** Identidade visual do tenant: tema, cores 60/30/10 e fonte dos títulos. */
superRouter.put("/stores/:id/brand", async (req, res) => {
  const body = parseBody(brandSchema, req, res);
  if (!body) return;
  const exists = await prisma.store.findUnique({ where: { id: req.params.id } });
  if (!exists) return res.status(404).json({ error: "Loja não encontrada" });
  const store = await prisma.store.update({ where: { id: req.params.id }, data: body, include: storeInclude });
  res.json(summarize(store));
});

// ---------- Cobranças ----------

/** Cria 1..36 cobranças mensais a partir do primeiro vencimento. */
superRouter.post("/stores/:id/invoices", async (req, res) => {
  const body = parseBody(invoicesSchema, req, res);
  if (!body) return;
  const store = await prisma.store.findUnique({ where: { id: req.params.id } });
  if (!store) return res.status(404).json({ error: "Loja não encontrada" });

  const data = Array.from({ length: body.months }, (_, n) => {
    const dueDate = addMonths(body.firstDueDate, n);
    const suffix = body.months > 1 ? ` · ${n + 1}/${body.months} (${monthLabel(dueDate)})` : "";
    return { storeId: store.id, description: body.description + suffix, amount: body.amount, dueDate };
  });
  await prisma.invoice.createMany({ data });
  res.status(201).json({ created: data.length });
});

/** Loja do autocadastro: pagou a mensalidade, já nasce a do mês seguinte. */
async function createNextInvoice(paid) {
  const store = await prisma.store.findUnique({ where: { id: paid.storeId }, include: { invoices: true } });
  if (!store.selfSignup) return;
  const hasLater = store.invoices.some((i) => i.status !== "CANCELED" && i.dueDate > paid.dueDate);
  if (hasLater) return;
  await prisma.invoice.create({
    data: {
      storeId: store.id,
      description: PLAN_DESCRIPTION,
      amount: PLAN_PRICE,
      dueDate: addMonths(dateOnly(paid.dueDate), 1),
    },
  });
}

superRouter.patch("/invoices/:id", async (req, res) => {
  const body = parseBody(z.object({ status: z.enum(["PENDING", "PAID", "CANCELED"]) }), req, res);
  if (!body) return;
  const exists = await prisma.invoice.findUnique({ where: { id: req.params.id } });
  if (!exists) return res.status(404).json({ error: "Cobrança não encontrada" });
  const invoice = await prisma.invoice.update({
    where: { id: req.params.id },
    data: { status: body.status, paidAt: body.status === "PAID" ? new Date() : null },
  });
  if (body.status === "PAID" && exists.status !== "PAID") await createNextInvoice(invoice);
  res.json(toInvoice(invoice));
});

// ---------- Pix de recebimento ----------

const settingsSchema = z.object({
  pixKey: z
    .string()
    .transform((v) => normalizePixKey(v))
    .refine((v) => v != null, "Chave Pix inválida. Use e-mail, CPF, CNPJ, +55 telefone ou chave aleatória"),
  pixName: z.string().trim().min(2, "Informe o nome do recebedor").max(60),
  pixCity: z.string().trim().min(2, "Informe a cidade").max(40),
});

superRouter.get("/settings", async (_req, res) => {
  const s = await getPixSettings();
  res.json({ pixKey: s.pixKey, pixName: s.pixName, pixCity: s.pixCity });
});

superRouter.put("/settings", async (req, res) => {
  const body = parseBody(settingsSchema, req, res);
  if (!body) return;
  const s = await prisma.platformSettings.upsert({
    where: { id: "default" },
    update: body,
    create: { id: "default", ...body },
  });
  res.json({ pixKey: s.pixKey, pixName: s.pixName, pixCity: s.pixCity });
});
