// Quick connectivity check — does NOT print connection strings or secrets.
import { neon } from "@neondatabase/serverless";
import { config as loadDotenv } from "@dotenvx/dotenvx";

loadDotenv({ path: ".env.local", quiet: true, ignore: ["MISSING_ENV_FILE"] });
loadDotenv({ path: ".env", quiet: true, ignore: ["MISSING_ENV_FILE"] });

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.error("Missing DATABASE_URL_UNPOOLED or DATABASE_URL");
  process.exit(1);
}

const sql = neon(url);
sql`SELECT 1 as test`
  .then((r) => {
    console.log("✓ Connected successfully:", JSON.stringify(r));
  })
  .catch((e) => {
    const msg = e instanceof Error ? e.message : String(e);
    // Redact anything that looks like a connection string
    const safe = msg.replace(/postgres(?:ql)?:\/\/[^\s]+/g, "[connection-string-redacted]");
    console.error("✗ Connection failed:", safe);
    process.exit(1);
  });