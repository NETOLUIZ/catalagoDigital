/**
 * Produção: cria/atualiza SÓ o super admin (sem loja demo).
 * Uso: npm run db:admin  (lê SUPER_ADMIN_EMAIL e SUPER_ADMIN_PASSWORD do .env)
 * Depois do primeiro uso, pode apagar SUPER_ADMIN_PASSWORD do .env.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const email = process.env.SUPER_ADMIN_EMAIL;
const password = process.env.SUPER_ADMIN_PASSWORD;
if (!email || !password || password.length < 12) {
  throw new Error("Defina SUPER_ADMIN_EMAIL e SUPER_ADMIN_PASSWORD (12+ caracteres) no server/.env");
}

const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash(password, 12);
await prisma.user.upsert({
  where: { email: email.toLowerCase() },
  update: { passwordHash, role: "SUPER", storeId: null },
  create: { email: email.toLowerCase(), passwordHash, role: "SUPER" },
});
console.log(`Super admin pronto: ${email}`);
await prisma.$disconnect();
