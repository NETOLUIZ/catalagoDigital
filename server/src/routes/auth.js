import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, signToken } from "../auth.js";
import { parseBody } from "../validation.js";

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { error: "Muitas tentativas. Aguarde alguns minutos." },
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(1, "Informe a senha"),
});

const publicUser = (u) => ({ id: u.id, email: u.email, role: u.role, storeId: u.storeId });

authRouter.post("/login", loginLimiter, async (req, res) => {
  const body = parseBody(loginSchema, req, res);
  if (!body) return;

  const user = await prisma.user.findUnique({ where: { email: body.email } });
  const ok = user && (await bcrypt.compare(body.password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: "E-mail ou senha inválidos" });

  res.json({ token: signToken(user), user: publicUser(user) });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(401).json({ error: "Sessão inválida" });
  res.json(publicUser(user));
});
