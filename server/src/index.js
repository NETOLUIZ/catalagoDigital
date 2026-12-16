import express from "express";
import cors from "cors";
import helmet from "helmet";
import { authRouter } from "./routes/auth.js";
import { signupRouter } from "./routes/signup.js";
import { publicRouter } from "./routes/public.js";
import { adminRouter } from "./routes/admin.js";
import { UPLOAD_DIR, uploadsRouter } from "./routes/uploads.js";
import { superRouter } from "./routes/super.js";

const app = express();
// Atrás do Nginx: usa o IP real do cliente (X-Forwarded-For) no limite de tentativas de login.
// Só ligue com TRUST_PROXY=1 quando a porta da API NÃO estiver exposta direto na internet.
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
const origins = (process.env.ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean);

// Imagens são lidas por outra origem (front) — inclusive como mask-image, que exige CORS.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: origins }));
app.use(express.json({ limit: "1mb" }));

app.use(
  "/uploads",
  (_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
  },
  express.static(UPLOAD_DIR, { maxAge: "30d", immutable: true, index: false })
);

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/auth", signupRouter);
app.use("/api/public", publicRouter);
app.use("/api/admin/uploads", uploadsRouter);
app.use("/api/admin", adminRouter);
app.use("/api/super", superRouter);

app.use((_req, res) => res.status(404).json({ error: "Rota não encontrada" }));

// Express 5 encaminha erros de rotas async para cá.
app.use((err, _req, res, _next) => {
  if (err?.code === "LIMIT_FILE_SIZE") return res.status(413).json({ error: "Arquivo maior que 8 MB" });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "JSON inválido" });
  console.error(err);
  res.status(500).json({ error: "Erro interno" });
});

const port = Number(process.env.PORT ?? 3010);
// Em produção use HOST=127.0.0.1: a API só é acessada pelo Nginx.
const host = process.env.HOST || undefined;
app.listen(port, host, () => console.log(`catalogo-server em http://${host ?? "localhost"}:${port}`));
