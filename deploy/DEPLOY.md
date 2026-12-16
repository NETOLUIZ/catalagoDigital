# Deploy — Catálogo Virtual (VPS Hostinger, Ubuntu)

Front: `https://catalogo.korentech.com.br` · API e fotos: `https://api.catalogo.korentech.com.br`

Tudo roda na mesma VPS: Nginx → Next.js (porta 3060) e Express (porta 3061), PostgreSQL local, PM2.
As portas 3060/3061 escutam só em 127.0.0.1; de fora, apenas 22, 80 e 443.

## 0. DNS (painel do domínio)

Dois registros **A** apontando para o IP da VPS: `catalogo` e `api.catalogo`.

## 1. Pacotes (uma vez)

```bash
sudo apt update && sudo apt install -y nginx postgresql certbot python3-certbot-nginx git
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs
sudo npm i -g pm2
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

## 2. Banco

```bash
sudo -u postgres psql -c "CREATE USER catalogo WITH PASSWORD '<senha-forte>';"
sudo -u postgres psql -c "CREATE DATABASE catalogo OWNER catalogo;"
```

## 3. Código

```bash
sudo mkdir -p /var/www && cd /var/www
sudo git clone https://github.com/NETOLUIZ/catalagoDigital.git catalogo
sudo chown -R $USER:$USER catalogo && cd catalogo
```

## 4. Variáveis (nunca vão pro Git)

`server/.env` — gere os segredos com `openssl rand -hex 48`:

```
DATABASE_URL="postgresql://catalogo:<senha-forte>@localhost:5432/catalogo?schema=public"
JWT_SECRET="<64+ caracteres aleatórios>"
PORT=3061
HOST=127.0.0.1
TRUST_PROXY=1
ALLOWED_ORIGINS="https://catalogo.korentech.com.br"
SUPER_ADMIN_EMAIL="<seu e-mail>"
SUPER_ADMIN_PASSWORD="<senha 12+>"
GOOGLE_CLIENT_ID="<Client ID do Google, opcional>"
```

`.env.production.local` (raiz) — lido no **build** do Next (mude e rode `npm run build` de novo):

```
NEXT_PUBLIC_API_URL=https://api.catalogo.korentech.com.br
NEXT_PUBLIC_USE_MOCK=false
NEXT_PUBLIC_SITE_URL=https://catalogo.korentech.com.br
NEXT_PUBLIC_CONTACT_WHATSAPP=<DDI+DDD+número da Korentech, opcional>
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<o mesmo GOOGLE_CLIENT_ID, opcional>
```

```bash
chmod 600 server/.env .env.production.local
```

## 5. Instalar, migrar, build

```bash
cd /var/www/catalogo/server && npm ci && npx prisma migrate deploy && npm run db:admin
cd /var/www/catalogo && npm ci && npm run build
```

Depois do `db:admin`, apague `SUPER_ADMIN_PASSWORD` do `server/.env`.
**Não rode `db:seed` em produção** (cria a loja demo).

## 6. Subir com PM2

```bash
cd /var/www/catalogo
pm2 start deploy/ecosystem.config.cjs && pm2 save && pm2 startup   # rode o comando que o startup mostrar
pm2 status
curl -s http://127.0.0.1:3061/api/health   # {"ok":true}
```

## 7. Nginx + HTTPS

Nesta VPS existe um bloco curinga `*.korentech.com.br` de outro projeto: **não use `certbot --nginx`**
(modo install) — ele grava o certificado do catálogo naquele bloco e derruba o HTTPS dos outros subdomínios.
Emita só o certificado (`certonly`) e use o arquivo do repositório, que já tem os blocos 443.

```bash
# 1) certificado (o Nginx ainda sem o catalogo.conf, ou com ele só em HTTP)
sudo certbot certonly --nginx -d catalogo.korentech.com.br -d api.catalogo.korentech.com.br
# 2) site
sudo cp deploy/nginx-catalogo.conf /etc/nginx/sites-available/catalogo.conf
sudo ln -s /etc/nginx/sites-available/catalogo.conf /etc/nginx/sites-enabled/catalogo.conf
sudo nginx -t && sudo systemctl reload nginx
```

Renovação automática: em `/etc/letsencrypt/renewal/catalogo.korentech.com.br.conf` deixe
`installer = None` e `renew_hook = systemctl reload nginx`.

## 8. Conferir

- `https://catalogo.korentech.com.br` → página da plataforma
- `https://catalogo.korentech.com.br/painel/login` → entrar como super admin
- Super → **Pix**: cadastrar a chave · Super → **Lojas** → criar a primeira loja

## Atualizar depois

```bash
cd /var/www/catalogo && git pull
cd server && npm ci && npx prisma migrate deploy && cd ..
npm ci && npm run build && pm2 restart catalogo-api catalogo-web
```

## Backup (diário)

Banco: `pg_dump` · Fotos: pasta `server/uploads/` — as duas precisam de backup.

```bash
# sudo crontab -e   (crontab do root)
0 3 * * * su postgres -c "pg_dump catalogo" | gzip > /var/backups/catalogo-$(date +\%F).sql.gz
5 3 * * * tar czf /var/backups/uploads-$(date +\%F).tgz -C /var/www/catalogo/server uploads
30 3 * * * find /var/backups \( -name 'catalogo-*' -o -name 'uploads-*' \) -mtime +14 -delete
```
