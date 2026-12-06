// PM2 — Catálogo Virtual (VPS). Uso: pm2 start deploy/ecosystem.config.cjs && pm2 save
// Os segredos ficam em server/.env e .env.production.local (nunca no Git).
const ROOT = "/var/www/catalogo";

module.exports = {
  apps: [
    {
      name: "catalogo-api",
      cwd: `${ROOT}/server`,
      script: "src/index.js",
      node_args: "--env-file=.env",
      env: { NODE_ENV: "production" },
      max_memory_restart: "300M",
    },
    {
      name: "catalogo-web",
      cwd: ROOT,
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000 -H 127.0.0.1",
      env: { NODE_ENV: "production" },
      max_memory_restart: "600M",
    },
  ],
};
