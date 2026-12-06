// Apply the migration SQL directly (bypasses Drizzle migrator which fails on Neon).
import { neon } from "@neondatabase/serverless";
import { config as loadDotenv } from "@dotenvx/dotenvx";
import * as fs from "node:fs";
import * as path from "node:path";

loadDotenv({ path: ".env.local", quiet: true, ignore: ["MISSING_ENV_FILE"] });
loadDotenv({ path: ".env", quiet: true, ignore: ["MISSING_ENV_FILE"] });

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.error("Missing DATABASE_URL_UNPOOLED or DATABASE_URL");
  process.exit(1);
}

const sql = neon(url);
const migrationFile = path.join(process.cwd(), "drizzle", "0000_phase2_schema.sql");

if (!fs.existsSync(migrationFile)) {
  console.error("Migration file not found:", migrationFile);
  process.exit(1);
}

const migrationSql = fs.readFileSync(migrationFile, "utf8");

async function main() {
  console.log("Applying migration: 0000_phase2_schema.sql");
  try {
    // Split by Drizzle's statement-breakpoint markers.
    const statements = migrationSql
      .split(/--> statement-breakpoint/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith("--"));

    for (const stmt of statements) {
      if (!stmt) continue;
      const preview = stmt.substring(0, 80).replace(/\n/g, " ");
      console.log("Executing:", preview, "...");
      await sql.query(stmt);
    }

    console.log("✓ Migration applied successfully.");
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const safe = message.replace(/postgres(?:ql)?:\/\/[^\s]+/g, "[redacted]");
    console.error("✗ Migration failed:", safe);
    process.exit(1);
  }
}

main();