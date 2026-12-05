import { NextResponse } from "next/server";
import { isAuthenticated } from "./auth";
import { storageConfigured } from "./config";

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (message: string, status: number) => json({ error: message }, status);

/** Rejects cross-site state changes. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}

export async function guard(req: Request, { storage = true } = {}) {
  if (req.method !== "GET" && !sameOrigin(req)) return fail("Cross-site request rejected.", 403);
  if (!(await isAuthenticated())) return fail("Please sign in to continue.", 401);
  if (storage && !storageConfigured()) return fail("Storage is not configured. Set BLOB_READ_WRITE_TOKEN.", 503);
  return null;
}
