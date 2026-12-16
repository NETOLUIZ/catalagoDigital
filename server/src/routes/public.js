import { Router } from "express";
import { prisma } from "../db.js";
import { toBanner, toPublicProduct, toStore } from "../serialize.js";
import { isBlocked } from "../subscription.js";

export const publicRouter = Router();

/** Vitrine: só loja ativa, produtos ativos e banners ativos. */
publicRouter.get("/:slug", async (req, res) => {
  const store = await prisma.store.findUnique({
    where: { slug: req.params.slug },
    include: {
      products: { where: { active: true }, orderBy: [{ featured: "desc" }, { createdAt: "desc" }] },
      banners: { where: { active: true }, orderBy: { order: "asc" } },
      invoices: { where: { status: "PENDING" } },
    },
  });
  if (!store || !store.active || isBlocked(store)) return res.status(404).json({ error: "Loja não encontrada" });

  res.json({
    ...toStore(store),
    products: store.products.map(toPublicProduct),
    banners: store.banners.map(toBanner),
  });
});
