import { createRequire } from "node:module";
import { defineConfig, env } from "prisma/config";

// .env local (pnpm) — optionnel en image Docker où Coolify injecte déjà les vars.
try {
  createRequire(import.meta.url)("dotenv").config();
} catch {
  // dotenv absent du runtime standalone : OK
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx --env-file=.env prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
