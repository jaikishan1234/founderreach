"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
export function CreateDraft({founderId}:{founderId:string}) {
 const [busy,setBusy]=useState(false),[error,setError]=useState("");const router=useRouter();
 async function create(){setBusy(true);setError("");try{const response=await fetch("/api/outreach",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({founder_id:founderId})});const result=await response.json();if(!response.ok)throw new Error(result.error?.message || "Unable to create draft.");router.push(`/outreach/${result.data.id}`);}catch(e){setError(e instanceof Error?e.message:"Unable to create draft.");setBusy(false);}}
 return <div><button onClick={create} disabled={busy} className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy?"Creating draft…":"Compose email"}</button>{error&&<p role="alert" className="mt-2 text-sm text-red-700">{error} <Link href="/outreach" className="underline">View outreach</Link></p>}</div>;
}
