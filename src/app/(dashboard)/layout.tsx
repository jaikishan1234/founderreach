import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/server/auth/session";
import { LogoutButton } from "./dashboard/logout-button";
export default async function Layout({children}:{children:React.ReactNode}) {
  if (!verifySession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/login");
  return <div className="min-h-screen bg-slate-50"><header className="border-b bg-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center gap-5 px-5 py-4"><Link href="/dashboard" className="mr-auto text-lg font-bold tracking-tight text-violet-700">✦ FounderReach</Link><nav className="flex flex-wrap gap-5 text-sm font-medium text-slate-600"><Link href="/discover">Discover</Link><Link href="/outreach">Outreach</Link><Link href="/profile">My profile</Link></nav><LogoutButton /></div></header>{children}</div>;
}
