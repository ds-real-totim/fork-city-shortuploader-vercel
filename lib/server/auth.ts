import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { lockedOut, password } from "./config";

export const COOKIE = "pm_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

const sign = (expires: string) =>
  createHmac("sha256", `${password()}\n${process.env.BLOB_READ_WRITE_TOKEN ?? ""}`).update(expires).digest("base64url");

const safeEqual = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export const passwordMatches = (attempt: string) => Boolean(password()) && safeEqual(attempt, password());

export function createSession(): string {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires)}`;
}

export async function isAuthenticated(): Promise<boolean> {
  if (lockedOut()) return false;
  if (!password()) return true;
  const [expires, mac] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(expires && mac) && Number(expires) > Date.now() && safeEqual(mac, sign(expires));
}
