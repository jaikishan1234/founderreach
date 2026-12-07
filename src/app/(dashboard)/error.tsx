"use client";
export default function ErrorPage({reset}:{error:Error;reset:()=>void}) { return <main className="mx-auto max-w-6xl p-10"><h1 className="text-xl font-semibold">Something went wrong</h1><p className="mt-2 text-slate-500">We could not load this page. Please try again.</p><button onClick={reset} className="mt-4 rounded-lg bg-violet-700 px-4 py-2 text-white">Try again</button></main>; }
