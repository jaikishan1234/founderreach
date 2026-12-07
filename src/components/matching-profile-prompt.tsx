import Link from "next/link";

export function MatchingProfilePrompt({roles,industries}:{roles:unknown;industries:unknown}) {
  const present=(value:unknown)=>Array.isArray(value) && value.some(item=>typeof item==="string" && item.trim().length>0);
  const missing=[!present(roles) && "preferred roles",!present(industries) && "preferred industries"].filter(Boolean);
  if(!missing.length)return null;
  return <div className="mt-6 rounded-xl border border-violet-200 bg-violet-50 px-5 py-4 text-sm text-violet-900"><p><span className="font-semibold">Improve your recommendations:</span> add {missing.join(" and ")} to your profile. These fields are optional and are never filled automatically.</p><Link href="/profile" className="mt-2 inline-block font-medium text-violet-700 underline">Update your profile →</Link></div>;
}
