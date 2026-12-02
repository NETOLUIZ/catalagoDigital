import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Cache Components (PPR) é experimental no Next 16 e, com notFound() dinâmico,
  // envia o shell estático (200) antes do conteúdo real resolver — a rota /[slug]
  // já respondia 200 pra lojas inexistentes. Desligado até maturar: correção do
  // status HTTP (crawlers do WhatsApp/Google) importa mais que streaming parcial aqui.
  turbopack: {
    // evita a detecção ambígua de root por um package-lock.json solto em C:\Users\acer
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
