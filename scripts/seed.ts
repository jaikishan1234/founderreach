// Idempotent seed script for startups and founders (docs/DATA_SOURCING.md §5).
// Validates seed JSON, upserts into Neon via Drizzle on unique keys (D-002: idempotent, safe to re-run).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config as loadDotenv } from "@dotenvx/dotenvx";
import { sql } from "drizzle-orm";
import { getDb } from "@/db/index";
import { startups, founders } from "@/db/schema/index";
import { startupsFileSchema, foundersFileSchema } from "@/lib/seed-schema";

// Load env vars from .env.local (not printed).
loadDotenv({ path: ".env.local", quiet: true, ignore: ["MISSING_ENV_FILE"] });

async function main() {
  console.log("Reading seed JSON from data/seed/...");
  const startupsPath = join(process.cwd(), "data", "seed", "startups.json");
  const foundersPath = join(process.cwd(), "data", "seed", "founders.json");
  const startupsRaw = JSON.parse(readFileSync(startupsPath, "utf-8"));
  const foundersRaw = JSON.parse(readFileSync(foundersPath, "utf-8"));

  console.log("Validating seed data with Zod...");
  const startupsResult = startupsFileSchema.safeParse(startupsRaw);
  if (!startupsResult.success) {
    console.error("✗ Invalid startups.json:");
    console.error(startupsResult.error.format());
    process.exit(1);
  }
  const foundersResult = foundersFileSchema.safeParse(foundersRaw);
  if (!foundersResult.success) {
    console.error("✗ Invalid founders.json:");
    console.error(foundersResult.error.format());
    process.exit(1);
  }

  const seedStartups = startupsResult.data;
  const seedFounders = foundersResult.data;
  console.log(`✓ Validated ${seedStartups.length} startups, ${seedFounders.length} founders`);

  const db = getDb();
  let insertedStartups = 0;
  let insertedFounders = 0;

  // Map slug → startup id (existing or newly inserted)
  const slugToId = new Map<string, string>();
  console.log("Seeding startups (skip existing — ids keep their original values)...");
  for (const s of seedStartups) {
    const existing = await db
      .select({ id: startups.id })
      .from(startups)
      .where(sql`${startups.slug} = ${s.slug}`)
      .limit(1);

    if (existing.length > 0) {
      slugToId.set(s.slug!, existing[0]!.id);
      console.log(`  • ${s.name} (${s.slug}) already exists — skipped`);
      continue;
    }

    const row = await db
      .insert(startups)
      .values({
        id: randomUUID(),
        name: s.name,
        slug: s.slug!,
        websiteUrl: s.website_url!,
        domain: s.domain!,
        description: s.description!,
        industry: s.industry!,
        tags: s.tags ?? [],
        location: s.location,
        foundedYear: s.founded_year,
        companyStage: s.company_stage,
        companySize: s.company_size,
        linkedinUrl: s.linkedin_url,
        careersUrl: s.careers_url,
        logoUrl: s.logo_url,
        sourceUrls: s.source_urls,
        lastVerifiedAt: new Date(),
      })
      .returning({ id: startups.id });

    insertedStartups++;
    console.log(`  ✓ Inserted ${s.name} (${s.slug})`);
    slugToId.set(s.slug!, row[0]!.id);
  }

  console.log("Seeding founders (skip existing (startup_id, full_name))...");
  for (const f of seedFounders) {
    const startupId = slugToId.get(f.startup_slug);
    if (!startupId) {
      console.error(`✗ Unknown startup_slug "${f.startup_slug}" for founder ${f.full_name}`);
      process.exit(1);
    }

    const existingFounder = await db
      .select({ id: founders.id })
      .from(founders)
      .where(sql`${founders.startupId} = ${startupId} AND ${founders.fullName} = ${f.full_name}`)
      .limit(1);

    if (existingFounder.length > 0) {
      console.log(`  • ${f.full_name} (${f.startup_slug}) already exists — skipped`);
      continue;
    }

    await db.insert(founders).values({
      id: randomUUID(),
      startupId,
      fullName: f.full_name,
      role: f.role,
      headline: f.title,
      education: f.education ?? [],
      experience: [],
      skills: f.skills ?? [],
      interests: f.interests ?? [],
      // No fabricated emails: everything stays unverified until an actual source or check exists.
      email: null,
      emailSourceType: "unknown",
      emailVerificationStatus: "unverified",
      sourceUrls: f.source_urls,
      lastVerifiedAt: new Date(),
    });

    insertedFounders++;
    console.log(`  ✓ Inserted ${f.full_name} (${f.startup_slug})`);
  }

  console.log("\n=== Seed summary ===");
  console.log(`Startups: ${insertedStartups} inserted, ${seedStartups.length - insertedStartups} skipped (already exist)`);
  console.log(`Founders: ${insertedFounders} inserted, ${seedFounders.length - insertedFounders} skipped (already exist)`);
  console.log("✓ Seed complete (idempotent — safe to re-run).");
}

main().catch((e) => {
  if (e instanceof Error && e.stack) {
    console.error("✗ Seed failed:", e.message);
    console.error(e.stack.split("\n").slice(1, 6).join("\n"));
  } else {
    console.error("✗ Seed failed:", String(e));
  }
  process.exit(1);
});