import { Router } from "express";
import multer from "multer";
import crypto from "node:crypto";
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
