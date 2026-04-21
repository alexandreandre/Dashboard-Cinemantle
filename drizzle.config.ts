import { defineConfig } from "drizzle-kit";

/**
 * Utilise `DATABASE_URL` depuis l’environnement (fichier `.env` à la racine
 * chargé automatiquement par drizzle-kit, ou variable exportée en shell).
 */
export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  strict: true,
});
