import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { getServerEnv } from "@/lib/env";
import * as schema from "@/lib/db/schema";

export function getDb() {
  const url = getServerEnv().DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL est absent : renseignez-le dans .env.local pour utiliser Postgres.",
    );
  }
  const sql = neon(url);
  return drizzle(sql, { schema });
}

export type Db = ReturnType<typeof getDb>;
