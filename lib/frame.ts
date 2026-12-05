/** Returns why a response forbids embedding on `ourOrigin`, or null if nothing forbids it. */
export function frameBlockReason(xfo: string | null, csp: string | null, targetUrl: string, ourOrigin: string): string | null {
  const sameOrigin = new URL(targetUrl).origin === ourOrigin;
  // frame-ancestors, when present, overrides X-Frame-Options. Multiple policies must all allow.
  const policies = (csp ?? "").split(",")
    .map((p) => p.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0]?.toLowerCase() === "frame-ancestors"))
    .filter((d): d is string[] => Boolean(d));
  if (policies.length) {
    const ours = new URL(ourOrigin);
    const allows = (src: string) => {
      const s = src.toLowerCase().replace(/\/$/, "");
      if (s === "*" || s === ours.protocol || s === ourOrigin) return true;
      if (s === "'self'") return sameOrigin;
      const m = /^(?:(https?):\/\/)?\*\.([^/:]+)$/.exec(s);
      return Boolean(m && (!m[1] || `${m[1]}:` === ours.protocol) && ours.hostname.endsWith(`.${m[2]}`));
    };
    return policies.every((p) => p.slice(1).some(allows)) ? null : "Its content security policy does not allow other sites to embed it.";
  }
  const values = (xfo ?? "").toLowerCase().split(",").map((v) => v.trim());
  if (values.includes("deny")) return "It refuses to be shown inside any frame (X-Frame-Options: DENY).";
  if (values.includes("sameorigin") && !sameOrigin) return "It only allows itself to frame its pages (X-Frame-Options: SAMEORIGIN).";
  return null;
}
