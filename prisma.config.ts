import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // CLI commands (migrate, seed) use the direct connection; the app uses DATABASE_URL (pooled on Neon).
    url: process.env.DIRECT_URL || process.env.DATABASE_URL,
  },
});
