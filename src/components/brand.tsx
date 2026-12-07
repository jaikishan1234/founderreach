import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
export function Brand({href="/"}:{href?:string}) {
  return <Link href={href} className="inline-flex shrink-0 items-center gap-2.5 font-semibold tracking-[-0.045em] text-slate-950"><span className="flex size-8 items-center justify-center rounded-[10px] bg-violet-700 text-white"><ArrowUpRight className="size-4.5" strokeWidth={2.5}/></span><span className="text-[19px]">founder<span className="text-violet-700">reach</span><span className="text-violet-700">.</span></span></Link>;
}
