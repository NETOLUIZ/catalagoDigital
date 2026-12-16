import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../db.js";
import { signToken } from "../auth.js";
import { addDays, todayBR } from "../billing.js";
import { RESERVED_SLUGS, slugify } from "../slug.js";
import { PLAN_DESCRIPTION, PLAN_PRICE, TRIAL_DAYS } from "../subscription.js";
import { parseBody } from "../validation.js";

/** Autocadastro público: cria a loja (tenant), o dono e a 1ª mensalidade. */
export const signupRouter = Router();

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  // Erro de digitação não conta: o limite é para contas criadas.
  skipFailedRequests: true,
  message: { error: "Muitos cadastros deste aparelho. Tente mais tarde." },
});

const signupSchema = z.object({
  storeName: z.string().trim().min(2, "Informe o nome da loja").max(80),
  // O cliente digita só DDD + número; o 55 entra aqui.
  whatsapp: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .transform((v) => (v.length === 10 || v.length === 11 ? `55${v}` : v))
    .refine((v) => v.length >= 12 && v.length <= 13, "Informe o WhatsApp com DDD"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(8, "Senha com pelo menos 8 caracteres").max(100),
});

signupRouter.post("/signup", signupLimiter, async (req, res) => {
  const body = parseBody(signupSchema, req, res);
  if (!body) return;

  const emailTaken = () => res.status(409).json({ error: "Esse e-mail já tem conta. Entre pelo painel." });
  if (await prisma.user.findUnique({ where: { email: body.email } })) return emailTaken();

  const passwordHash = await bcrypt.hash(body.password, 12);
  const base = slugify(body.storeName);

  // Endereço repetido vira loja-2, loja-3...; a chave única do banco decide em caso de corrida.
  for (let n = 1; n <= 50; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (RESERVED_SLUGS.has(slug)) continue;
    try {
      const store = await prisma.store.create({
        data: {
          name: body.storeName,
          slug,
          whatsapp: body.whatsapp,
          selfSignup: true,
          users: { create: { email: body.email, passwordHash, role: "OWNER" } },
          invoices: {
            create: {
              description: PLAN_DESCRIPTION,
              amount: PLAN_PRICE,
              dueDate: new Date(addDays(todayBR(), TRIAL_DAYS)),
            },
          },
        },
        include: { users: true },
      });
      const user = store.users[0];
      return res.status(201).json({
        token: signToken(user),
        user: { id: user.id, email: user.email, role: user.role, storeId: store.id },
      });
    } catch (err) {
      if (err?.code !== "P2002") throw err;
      if (String(err.meta?.target ?? "").includes("email")) return emailTaken();
    }
  }
  res.status(409).json({ error: "Escolha outro nome para a loja" });
});
