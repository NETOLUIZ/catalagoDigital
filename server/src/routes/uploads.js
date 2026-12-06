import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { requireOwner } from "../auth.js";

export const UPLOAD_DIR = path.resolve(import.meta.dirname, "../../uploads");

const TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // Nome aleatório: nunca usa o nome enviado pelo usuário.
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + TYPES[file.mimetype]),
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype in TYPES),
});

export const uploadsRouter = Router();

uploadsRouter.post("/", requireOwner, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Envie uma imagem JPG, PNG ou WEBP de até 8 MB" });
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

// ---------- Recorte com IA (Photoroom) ----------

const PHOTOROOM_URL = "https://sdk.photoroom.com/v1/segment";
const MIME_BY_EXT = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

// Cada recorte custa crédito no Photoroom: limita por loja.
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => req.user.storeId,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Limite de 30 recortes por hora atingido. Tente mais tarde." },
});

/**
 * Gera o recorte (PNG transparente) de uma foto já enviada para /uploads.
 * Só aceita arquivos do próprio servidor: nunca busca URL externa.
 */
uploadsRouter.post("/ai-mask", requireOwner, aiLimiter, async (req, res) => {
  const apiKey = process.env.PHOTOROOM_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "Recorte com IA ainda não configurado. Fale com o suporte." });

  const match = /^\/uploads\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/.exec(String(req.body?.imageUrl ?? ""));
  if (!match) return res.status(400).json({ error: "Envie a foto principal pelo painel antes de gerar o recorte." });

  const filename = match[1];
  let bytes;
  try {
    bytes = await fs.readFile(path.join(UPLOAD_DIR, filename));
  } catch {
    return res.status(404).json({ error: "Foto não encontrada. Envie a foto de novo." });
  }

  const form = new FormData();
  form.append("image_file", new Blob([bytes], { type: MIME_BY_EXT[path.extname(filename)] }), filename);
  form.append("format", "png");
  form.append("crop", "false"); // mantém o enquadramento da foto: o recorte precisa ficar alinhado a ela

  let response;
  try {
    response = await fetch(PHOTOROOM_URL, {
      method: "POST",
      headers: { "x-api-key": apiKey },
      body: form,
      signal: AbortSignal.timeout(60_000),
    });
  } catch (err) {
    console.error("photoroom:", err?.message);
    return res.status(502).json({ error: "A IA não respondeu. Tente de novo em instantes." });
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("photoroom:", response.status, detail.slice(0, 300));
    const msg =
      response.status === 402
        ? "Créditos de IA esgotados. Fale com o suporte."
        : response.status === 401 || response.status === 403
          ? "Chave da IA inválida. Fale com o suporte."
          : "A IA não conseguiu recortar essa foto. Tente outra foto com a peça bem visível.";
    return res.status(502).json({ error: msg });
  }

  const out = `${crypto.randomUUID()}.png`;
  await fs.writeFile(path.join(UPLOAD_DIR, out), Buffer.from(await response.arrayBuffer()));
  res.status(201).json({ url: `/uploads/${out}` });
});
