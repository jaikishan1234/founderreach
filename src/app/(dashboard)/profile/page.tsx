import { getProfile } from "@/server/profile";
import { ProfileForm } from "./profile-form";
export const dynamic = "force-dynamic";
export default async function ProfilePage() { const profile = await getProfile(); return <ProfileForm initial={profile ? JSON.parse(JSON.stringify(profile)) : null} />; }
