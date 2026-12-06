import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { requireOwner } from "../auth.js";
import { toWebp } from "../images.js";

export const UPLOAD_DIR = path.resolve(import.meta.dirname, "../../uploads");

const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

// Fica em memória só até converter: o que vai para o disco é sempre o WebP.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(null, TYPES.has(file.mimetype)),
});

/** Converte para WebP e salva com nome aleatório (nunca o nome enviado). Devolve o caminho público. */
async function saveAsWebp(input) {
  const name = `${crypto.randomUUID()}.webp`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), await toWebp(input));
  return `/uploads/${name}`;
}

export const uploadsRouter = Router();

uploadsRouter.post("/", requireOwner, upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Envie uma imagem JPG, PNG ou WEBP de até 8 MB" });
  try {
    res.status(201).json({ url: await saveAsWebp(req.file.buffer) });
  } catch (err) {
    console.error("upload:", err?.message);
    res.status(400).json({ error: "Não foi possível ler essa imagem. Envie outra foto JPG, PNG ou WEBP." });
  }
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

  try {
    res.status(201).json({ url: await saveAsWebp(Buffer.from(await response.arrayBuffer())) });
  } catch (err) {
    console.error("photoroom:", err?.message);
    res.status(502).json({ error: "A IA devolveu um recorte inválido. Tente de novo." });
  }
});
