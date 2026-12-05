import { COOKIE, SESSION_SECONDS, createSession, isAuthenticated, passwordMatches } from "@/lib/server/auth";
import { lockedOut, maxUploadBytes, password, quotaBytes, storageConfigured } from "@/lib/server/config";
import { fail, json, sameOrigin } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const authenticated = await isAuthenticated();
  return json({
    authenticated,
    passwordRequired: Boolean(password()),
    lockedOut: lockedOut(),
    ...(authenticated && { storageConfigured: storageConfigured(), maxUploadBytes: maxUploadBytes(), quotaBytes: quotaBytes() }),
  });
}

// Best-effort brute-force throttle (per server instance).
const attempts = new Map<string, { count: number; reset: number }>();

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Cross-site request rejected.", 403);
  const key = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now();
  if (attempts.size > 1000) attempts.clear();
  const entry = attempts.get(key);
  const state = entry && entry.reset > now ? entry : { count: 0, reset: now + 10 * 60_000 };
  if (state.count >= 10) return fail("Too many attempts. Try again in a few minutes.", 429);

  const body = await req.json().catch(() => null);
  if (typeof body?.password !== "string" || body.password.length > 500) return fail("Enter your password.", 400);
  if (!passwordMatches(body.password)) {
    attempts.set(key, { ...state, count: state.count + 1 });
    return fail("That password is not correct.", 401);
  }
  attempts.delete(key);
  const res = json({ ok: true });
  res.cookies.set(COOKIE, createSession(), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_SECONDS,
    secure: new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https",
  });
  return res;
}

export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail("Cross-site request rejected.", 403);
  const res = json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
