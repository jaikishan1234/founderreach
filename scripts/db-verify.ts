// Verify the six tables, enums, and indexes exist.
import { neon } from "@neondatabase/serverless";
import { config as loadDotenv } from "@dotenvx/dotenvx";

loadDotenv({ path: ".env.local", quiet: true, ignore: ["MISSING_ENV_FILE"] });
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.error("Missing DATABASE_URL_UNPOOLED or DATABASE_URL");
  process.exit(1);
}
const sql = neon(url);

const expectedTables = ["profiles", "startups", "founders", "email_drafts", "outreach_events", "rate_limits"];
const expectedEnums = [
  "profile_source", "email_source_type", "email_verification_status",
  "generation_method", "draft_status", "outreach_event_type", "send_mode"
];

async function main() {
  console.log("Verifying Phase 2 schema...\n");

  // Check tables
  const tables = await sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`;
  const tableNames = tables.map((t) => t.table_name);
  console.log("Tables found:", tableNames.join(", "));
  for (const t of expectedTables) {
    if (!tableNames.includes(t)) {
      console.error("✗ Missing table:", t);
      process.exit(1);
    }
  }
  console.log("✓ All 6 tables exist.\n");

  // Check enums
  const enums = await sql`SELECT t.typname FROM pg_type t JOIN pg_namespace n ON t.typnamespace = n.oid WHERE n.nspname = 'public' AND t.typtype = 'e'`;
  const enumNames = enums.map((e) => e.typname);
  console.log("Enums found:", enumNames.join(", "));
  for (const e of expectedEnums) {
    if (!enumNames.includes(e)) {
      console.error("✗ Missing enum:", e);
      process.exit(1);
    }
  }
  console.log("✓ All 7 enums exist.\n");

  // Check a few key indexes
  const indexes = await sql`SELECT indexname FROM pg_indexes WHERE schemaname = 'public'`;
  const indexNames = indexes.map((i) => i.indexname);
  const keyIndexes = ["rate_limits_expires_at_idx", "startups_industry_idx", "founders_startup_id_idx"];
  for (const idx of keyIndexes) {
    if (!indexNames.includes(idx)) {
      console.error("✗ Missing index:", idx);
      process.exit(1);
    }
  }
  console.log("✓ Key indexes exist.\n");

  console.log("✓ Phase 2 schema verification complete.");
}

main().catch((e) => {
  console.error("Verification failed:", e.message);
  process.exit(1);
});