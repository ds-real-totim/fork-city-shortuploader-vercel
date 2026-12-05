import { parsePathname } from "./files.ts";

export const SHARE_PATH = /^\/f\/([a-f0-9]{32})$/;

/**
 * Turns typed text into a loadable address, or null if unsupported.
 * Our own Blob URLs become extension-free share paths; external URLs are left intact.
 */
export function normalizeAddress(input: string, origin: string, ownHosts: string[]): string | null {
  let text = input.trim();
  if (!text || /\s/.test(text)) return null;
  if (SHARE_PATH.test(text)) return origin + text;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
    if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text)) return null; // javascript:, data:, mailto: …
    text = `${/^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(text) ? "http" : "https"}://${text}`;
  }
  let url: URL;
  try { url = new URL(text); } catch { return null; }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.origin === origin) return SHARE_PATH.test(url.pathname) ? origin + url.pathname : null; // never frame the app itself
  if (ownHosts.includes(url.host)) {
    try {
      const file = parsePathname(decodeURIComponent(url.pathname.slice(1)));
      if (file) return `${origin}/f/${file.id}`;
    } catch { /* malformed escape: treat as external */ }
  }
  return url.href;
}

