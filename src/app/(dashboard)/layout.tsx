import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { SESSION_COOKIE, verifySession } from "@/server/auth/session";
import { Brand } from "@/components/brand";
import { WorkspaceNav } from "@/components/workspace-nav";
import { LogoutButton } from "./dashboard/logout-button";
export default async function Layout({children}:{children:React.ReactNode}) {
  if (!verifySession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/login");
  return <div className="workspace min-h-screen bg-[#f7f7fa] text-slate-900"><aside className="fixed inset-y-0 left-0 z-20 hidden w-[228px] flex-col border-r border-slate-200/80 bg-white px-5 py-7 lg:flex"><Brand href="/dashboard"/><p className="mb-3 mt-12 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Your workspace</p><WorkspaceNav/><div className="mt-auto rounded-2xl bg-[#f1edff] p-4"><Sparkles className="size-4 text-violet-700"/><p className="mt-3 text-sm font-semibold text-slate-900">Thoughtful outreach.</p><p className="mt-1 text-xs leading-5 text-slate-500">Find the right context, then make it personal.</p><div className="mt-4 border-t border-violet-200/80 pt-3"><LogoutButton/></div></div></aside><div className="lg:pl-[228px]"><header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm lg:hidden"><div className="flex items-center justify-between px-5 py-4"><Brand href="/dashboard"/><LogoutButton/></div><div className="overflow-x-auto px-3 pb-2"><WorkspaceNav mobile/></div></header>{children}</div></div>;
}
