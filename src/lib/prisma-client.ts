import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/*
 * One Prisma client per process, shared via globalThis so the app and instrumentation
 * (separate bundles) use the same connection pool. Import from "@/lib/db" in app code.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  // Opening a TLS connection to a remote database is the slowest step (≈1.5 s to Neon from far away),
  // so keep connections open between requests instead of pg's default 10 s idle timeout.
  const adapter = new PrismaPg({
    connectionString,
    max: 10,
    idleTimeoutMillis: 10 * 60 * 1000,
    connectionTimeoutMillis: 20_000,
    keepAlive: true,
  });
  return new PrismaClient({ adapter });
}

export const prisma = (globalForPrisma.prisma ??= createClient());

/** Opens a few pooled connections up front so the first visitors don't pay the handshake. */
export async function warmDatabase(connections = 4) {
  await Promise.all(Array.from({ length: connections }, () => prisma.$queryRawUnsafe("SELECT 1"))).catch(() => undefined);
}
