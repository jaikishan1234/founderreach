import { updateProfile } from "@/server/profile-handler";
export async function POST(request: Request) { return updateProfile(request, true); }
