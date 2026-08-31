import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";

process.loadEnvFile(".env");

async function main() {
  const { db, pool } = await import("./client");

  try {
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  } finally {
    await pool.end();
  }
}

void main();
