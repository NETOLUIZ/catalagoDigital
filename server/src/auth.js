import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) {
  throw new Error("JWT_SECRET ausente ou curto demais (mínimo 32 caracteres) — veja server/.env.example");
}

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, storeId: user.storeId }, SECRET, {
    expiresIn: "7d",
  });
}

function readToken(req) {
  const header = req.headers.authorization ?? "";
  if (!header.startsWith("Bearer ")) return null;
  try {
    const payload = jwt.verify(header.slice(7), SECRET);
    return { id: payload.sub, role: payload.role, storeId: payload.storeId ?? null };
  } catch {
    return undefined;
  }
}

/** Qualquer usuário logado. */
export function requireAuth(req, res, next) {
  const user = readToken(req);
  if (user === null) return res.status(401).json({ error: "Faça login para continuar" });
  if (!user) return res.status(401).json({ error: "Sessão expirada, faça login de novo" });
  req.user = user;
  next();
}

/** Dono de loja. A loja vem SEMPRE do token, nunca da requisição. */
export function requireOwner(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== "OWNER" || !req.user.storeId) {
      return res.status(403).json({ error: "Acesso restrito ao dono da loja" });
    }
    next();
  });
}

/** Super admin da plataforma (Korentech). */
export function requireSuper(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== "SUPER") return res.status(403).json({ error: "Acesso restrito ao administrador" });
    next();
  });
}
