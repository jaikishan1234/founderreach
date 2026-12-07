"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, LayoutDashboard, Mail, UserRound } from "lucide-react";
const links=[{href:"/dashboard",label:"Overview",icon:LayoutDashboard},{href:"/discover",label:"Discover",icon:Compass},{href:"/outreach",label:"Outreach",icon:Mail},{href:"/profile",label:"My profile",icon:UserRound}];
export function WorkspaceNav({mobile=false}:{mobile?:boolean}) {
 const pathname=usePathname();
 return <nav aria-label="Workspace navigation" className={mobile?"flex min-w-max gap-1":"space-y-1"}>{links.map(({href,label,icon:Icon})=>{const active=pathname===href || (href==="/discover" && pathname.startsWith("/founders/")) || (href==="/outreach" && pathname.startsWith("/outreach/"));return <Link key={href} href={href} aria-current={active?"page":undefined} className={`${mobile?"px-3 py-2":"px-3.5 py-3"} flex items-center gap-3 rounded-xl text-[13px] font-medium transition-colors ${active?"bg-violet-100 text-violet-800":"text-slate-500 hover:bg-slate-100 hover:text-slate-900"}`}><Icon className="size-[17px] shrink-0" aria-hidden="true"/>{label}</Link>})}</nav>;
}
