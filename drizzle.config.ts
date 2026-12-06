import { defineConfig } from "drizzle-kit";
import { config as loadDotenv } from "@dotenvx/dotenvx";

// Load local env for Drizzle CLI commands without exposing values:
// quiet:true never prints parsed values; dotenvx does not override variables
// already set in the real environment (CI, shells stay authoritative).
// The Neon credentials themselves live only in local env files — never here.
loadDotenv({ path: ".env.local", quiet: true });
loadDotenv({ path: ".env", quiet: true });

// Migrations use the direct (unpooled) connection per docs/SECURITY.md §7.
// DATABASE_URL_UNPOOLED falls back to DATABASE_URL for local development.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!url) {
  throw new Error(
    "Missing environment variable: DATABASE_URL_UNPOOLED (or DATABASE_URL). See .env.example.",
  );
}

export default defineConfig({
  schema: "./src/db/schema/*.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url,
  },
  strict: true,
  verbose: true,
});