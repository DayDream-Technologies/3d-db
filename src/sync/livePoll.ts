/** Polling support for “live” schema JSON; used with store `liveMode: "poll"`. */

const encoder = new TextEncoder();

/**
 * Build an absolute URL for fetch: supports `/path` (with Vite base) and `http(s)://…`.
 */
export function resolveLiveUrl(liveUrl: string): string {
  if (
    liveUrl.startsWith("http://") ||
    liveUrl.startsWith("https://") ||
    liveUrl.startsWith("file:")
  ) {
    return liveUrl;
  }
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  if (liveUrl.startsWith("/")) {
    return `${base}${liveUrl}`;
  }
  return `${base}/${liveUrl}`;
}

/**
 * Subtle hash (hex) of the full response body. Used to skip re-parses on unchanged data.
 */
export async function hashBodyText(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Fetch a URL; returns `{ text, hash }` when the content hash differs from `previousHash`.
 * Returns `null` if unchanged, throws on non-ok HTTP.
 */
export async function fetchIfChanged(
  liveUrl: string,
  previousHash: string | null
): Promise<{ text: string; hash: string } | null> {
  const url = resolveLiveUrl(liveUrl);
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(
      `Live poll failed: ${res.status} ${res.statusText} for ${url}`
    );
  }
  const text = await res.text();
  const hash = await hashBodyText(text);
  if (previousHash != null && hash === previousHash) {
    return null;
  }
  return { text, hash };
}
