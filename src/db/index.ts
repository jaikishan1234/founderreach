// Shared Neon serverless Drizzle client (docs/ARCHITECTURE.md §4: src/db/index.ts).
// Server-only: uses the pooled Neon HTTP connection for normal queries.
// Transactions use @neondatabase/serverless `transaction()`, which Drizzle's
// neon driver wraps into a non-interactive transaction (ARCHITECTURE.md §6:
// Node.js runtime handlers that need transactions; no Edge runtime).
import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";
import { getEnv } from "@/lib/env";

export type Db = NeonDatabase<typeof schema>;

let client: Db | null = null;

/** Lazily create (and cache) the pooled Drizzle client from DATABASE_URL. */
export function getDb(): Db {
  if (!client) {
    const { DATABASE_URL } = getEnv();
    const pool = new Pool({ connectionString: DATABASE_URL });
    client = drizzle(pool, { schema });
  }
  return client;
}

/** Test helper: drop the cached client so the next getDb() re-reads env. */
export function resetDbCache(): void {
  client = null;
}