// Shared response-envelope helpers (docs/API_SPEC.md §1.1).
import { NextResponse } from "next/server";

export function apiOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, { status: 200, ...init, headers: { ...(init?.headers ?? {}), "Cache-Control": "no-store" } });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
  headers?: Record<string, string>,
) {
  return NextResponse.json(
    { error: { code, message, ...(fields ? { fields } : {}) } },
    { status, headers: { "Cache-Control": "no-store", ...(headers ?? {}) } },
  );
}