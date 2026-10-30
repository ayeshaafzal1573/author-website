/**
 * Creates (or resets the password of) an admin account.
 *   npm run admin:create -- --email you@example.com --name "Your Name" --password "a-long-password" [--role OWNER]
 * Falls back to ADMIN_EMAIL / ADMIN_NAME / ADMIN_PASSWORD from .env.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const email = (arg("email") || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const name = arg("name") || process.env.ADMIN_NAME || "Site Owner";
  const password = arg("password") || process.env.ADMIN_PASSWORD || "";
  const role = (arg("role") || "OWNER").toUpperCase() as "OWNER" | "ADMIN" | "EDITOR";

  if (!email || !email.includes("@")) throw new Error("Provide --email or set ADMIN_EMAIL");
  if (password.length < 10) throw new Error("Password must be at least 10 characters (--password or ADMIN_PASSWORD)");
  if (!["OWNER", "ADMIN", "EDITOR"].includes(role)) throw new Error("Role must be OWNER, ADMIN or EDITOR");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.adminUser.upsert({
    where: { email },
    create: { email, name, role, passwordHash },
    update: { passwordHash, isActive: true, role },
  });
  await prisma.session.deleteMany({ where: { adminUserId: admin.id } });
  console.log(`✓ Admin ready: ${admin.email} (${admin.role}). Sign in at /admin/login`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(`✗ ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
