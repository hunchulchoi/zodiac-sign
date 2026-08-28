import { drizzle } from "drizzle-orm/node-postgres";
import { existsSync } from "node:fs";
import { Pool } from "pg";
import * as schema from "./schema";

if (!process.env.DATABASE_URL && existsSync(".env")) {
  process.loadEnvFile(".env");
}

// Keep database connection setup import-safe for Next's production build; the
// deployed container supplies DATABASE_URL at runtime through its environment.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const db = drizzle({ client: pool, schema });
