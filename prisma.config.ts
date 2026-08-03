import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Next.js convention keeps local secrets in .env.local, not .env — the Prisma
// CLI runs outside Next's own env loader, so load it explicitly here.
config({ path: ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx --env-file=.env.local prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
