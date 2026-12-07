import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import type { ProfileInput } from "@/lib/profile";

export async function getProfile() { return (await getDb().select().from(profiles).limit(1))[0] ?? null; }
export async function saveProfile(input: ProfileInput, confirm: boolean) {
  const db = getDb();
  const existing = await getProfile();
  const values = { ...input, updatedAt: new Date(), ...(confirm && !existing?.confirmedAt ? { confirmedAt: new Date() } : {}) };
  if (existing) return (await db.update(profiles).set(values).where(eq(profiles.id, existing.id)).returning())[0];
  return (await db.insert(profiles).values({ ...values, id: crypto.randomUUID(), profileSource: "manual" }).returning())[0];
}
