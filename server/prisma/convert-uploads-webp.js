// Converte para WebP as fotos já salvas em uploads/ e atualiza os caminhos no banco.
// Uso: node --env-file=.env prisma/convert-uploads-webp.js          (só mostra o que faria)
//      node --env-file=.env prisma/convert-uploads-webp.js --apply  (converte e grava)
// Não apaga os arquivos antigos: sacolas abertas nos celulares ainda podem apontar para eles.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { toWebp } from "../src/images.js";
import { UPLOAD_DIR } from "../src/routes/uploads.js";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();
const LOCAL = /^\/uploads\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp)$/;

/** Caminho antigo -> novo (cada arquivo é convertido uma vez, mesmo usado em vários lugares). */
const converted = new Map();
let before = 0;
let after = 0;

async function convert(url) {
  if (!url || !LOCAL.test(url)) return url;
  if (converted.has(url)) return converted.get(url);
  let next = url;
  try {
    const input = await fs.readFile(path.join(UPLOAD_DIR, path.basename(url)));
    const output = await toWebp(input);
    // Já é WebP sem ganho real (ex.: convertido antes): recomprimir só perderia qualidade.
    if (url.endsWith(".webp") && output.length > input.length * 0.7) {
      converted.set(url, url);
      return url;
    }
    next = `/uploads/${crypto.randomUUID()}.webp`;
    if (apply) await fs.writeFile(path.join(UPLOAD_DIR, path.basename(next)), output);
    before += input.length;
    after += output.length;
    console.log(`${url} (${kb(input.length)}) -> ${next} (${kb(output.length)})`);
  } catch (err) {
    console.error(`PULADO ${url}: ${err.message}`);
  }
  converted.set(url, next);
  return next;
}

const kb = (n) => `${Math.round(n / 1024)} KB`;
const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

let rows = 0;

for (const store of await prisma.store.findMany({ select: { id: true, logoUrl: true } })) {
  const logoUrl = await convert(store.logoUrl);
  if (logoUrl !== store.logoUrl) {
    rows++;
    if (apply) await prisma.store.update({ where: { id: store.id }, data: { logoUrl } });
  }
}

for (const product of await prisma.product.findMany({
  select: { id: true, imageUrl: true, images: true, maskUrl: true, colors: true },
})) {
  const data = {
    imageUrl: await convert(product.imageUrl),
    images: await Promise.all(product.images.map(convert)),
    maskUrl: await convert(product.maskUrl),
    colors: Array.isArray(product.colors)
      ? await Promise.all(product.colors.map(async (c) => ({ ...c, imageUrl: await convert(c?.imageUrl ?? null) })))
      : product.colors,
  };
  const original = { imageUrl: product.imageUrl, images: product.images, maskUrl: product.maskUrl, colors: product.colors };
  if (changed(data, original)) {
    rows++;
    if (apply) await prisma.product.update({ where: { id: product.id }, data });
  }
}

for (const banner of await prisma.banner.findMany({ select: { id: true, imageUrl: true } })) {
  const imageUrl = await convert(banner.imageUrl);
  if (imageUrl !== banner.imageUrl) {
    rows++;
    if (apply) await prisma.banner.update({ where: { id: banner.id }, data: { imageUrl } });
  }
}

console.log(
  `\n${apply ? "FEITO" : "SIMULAÇÃO (nada gravado; rode com --apply)"}: ` +
    `${[...converted].filter(([a, b]) => a !== b).length} fotos, ${rows} registros, ${kb(before)} -> ${kb(after)}`
);
await prisma.$disconnect();
