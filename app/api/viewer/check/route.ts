import http from "node:http";
import https from "node:https";
import { lookup, type LookupAddress } from "node:dns";
import { isIP, type LookupFunction } from "node:net";
import { frameBlockReason } from "@/lib/frame";
import { isPublicAddress } from "@/lib/net";
import { fail, guard, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

class Refused extends Error {}

// Validates the address actually used for the connection (prevents DNS rebinding).
const safeLookup: LookupFunction = (host, options, callback) => {
  lookup(host, { ...options, all: true }, (err, result) => {
    const addresses = result as unknown as LookupAddress[];
    if (err) return callback(err, "", 4);
    if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) return callback(new Refused(), "", 4);
    if (options.all) (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  });
};

function head(url: URL): Promise<{ status: number; headers: http.IncomingHttpHeaders }> {
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Refused();
  const literal = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(literal) && !isPublicAddress(literal)) throw new Refused();
  return new Promise((resolve, reject) => {
    const req = (url.protocol === "https:" ? https : http).request(
      url,
      { method: "GET", lookup: safeLookup, agent: false, signal: AbortSignal.timeout(6000),
        headers: { "user-agent": "PageManager-EmbedCheck/2.0", accept: "text/html,*/*" } },
      (res) => { resolve({ status: res.statusCode ?? 0, headers: res.headers }); res.destroy(); },
    );
    req.on("error", reject);
    req.end();
  });
}

export async function GET(req: Request) {
  const denied = await guard(req, { storage: false });
  if (denied) return denied;
  const params = new URL(req.url).searchParams;
  const ourHost = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const ourOrigin = `${req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "")}://${ourHost}`;
  let url: URL;
  try { url = new URL(params.get("url") ?? ""); } catch { return fail("Invalid URL.", 400); }
  if (url.href.length > 4000) return fail("URL is too long.", 400);

  try {
    for (let hop = 0; hop < 5; hop++) {
      const res = await head(url);
      const location = res.headers.location;
      if (res.status >= 300 && res.status < 400 && location) { url = new URL(location, url); continue; }
      const header = (name: string) => [res.headers[name]].flat().filter(Boolean).join(", ") || null;
      const reason = frameBlockReason(header("x-frame-options"), header("content-security-policy"), url.href, ourOrigin);
      return json(reason ? { status: "blocked", reason } : { status: "ok" });
    }
    return json({ status: "unknown", reason: "The address redirects too many times." });
  } catch (error) {
    if (error instanceof Refused || (error as Error).cause instanceof Refused)
      return json({ status: "unknown", reason: "Private or unsupported addresses are not checked." });
    return json({ status: "unknown", reason: "The site could not be reached to check embedding." });
  }
}
