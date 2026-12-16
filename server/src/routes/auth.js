import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, signToken } from "../auth.js";
import { verifyGoogle } from "../google.js";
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
  const ok = user?.passwordHash && (await bcrypt.compare(body.password, user.passwordHash));
  if (!ok) return res.status(401).json({ error: "E-mail ou senha inválidos" });

  res.json({ token: signToken(user), user: publicUser(user) });
});

const googleSchema = z.object({
  credential: z.string().min(1).max(4096),
  /** Só na primeira vez de quem já tinha conta com senha. */
  password: z.string().max(100).optional(),
});

/** Entrar com Google. Só donos de loja: o super admin continua apenas com senha. */
authRouter.post("/google", loginLimiter, async (req, res) => {
  const body = parseBody(googleSchema, req, res);
  if (!body) return;

  const google = await verifyGoogle(body.credential);
  if (!google) return res.status(401).json({ error: "Não foi possível confirmar sua conta Google" });

  let user = await prisma.user.findUnique({ where: { googleId: google.googleId } });
  if (!user) {
    const byEmail = await prisma.user.findUnique({ where: { email: google.email } });
    if (!byEmail) {
      return res.status(404).json({ error: "Ainda não há loja com esse e-mail", code: "SIGNUP_REQUIRED" });
    }
    if (byEmail.role !== "OWNER") return res.status(403).json({ error: "Essa conta entra só com senha" });
    // O e-mail do cadastro não foi confirmado: só vincula quem provar que sabe a senha.
    const ok = body.password && byEmail.passwordHash && (await bcrypt.compare(body.password, byEmail.passwordHash));
    if (!ok) {
      return res.status(409).json({
        error: body.password ? "Senha incorreta" : "Digite sua senha uma vez para ligar sua conta Google",
        code: "LINK_REQUIRED",
      });
    }
    user = await prisma.user.update({ where: { id: byEmail.id }, data: { googleId: google.googleId } });
  }
  if (user.role !== "OWNER") return res.status(403).json({ error: "Essa conta entra só com senha" });

  res.json({ token: signToken(user), user: publicUser(user) });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(401).json({ error: "Sessão inválida" });
  res.json(publicUser(user));
});
