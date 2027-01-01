/**
 * apps/android/webfetch.ts — the web_fetch tool's pure core (Phase 2 of
 * the Concierge agent-harness plan, owner order 2027-01-01: "if you
 * need to query a website, you can do that too").
 *
 * PURE (no react-native imports) — jest covers it whole. The URL guard
 * is an SSRF wall: only public http/https hosts — loopback, private,
 * link-local and .local/.internal names are refused (the on-device
 * llama-server at 127.0.0.1:8399 must never be reachable through the
 * agent). The HTML → text reduction strips scripts/styles/tags and
 * collapses whitespace; the result is capped (the agent loop truncates
 * again to AGENT_RESULT_CAP).
 *
 * @format
 */

export const WEB_FETCH_MAX_CHARS = 4000;
export const WEB_FETCH_TIMEOUT_MS = 8000;

/** Parse an http(s) URL's hostname (regex — RN's URL polyfill is
 *  partial). Returns null for anything not http/https. */
export function fetchHost(raw: string): string | null {
  const m = /^(https?):\/\/([^/?#]+)/i.exec(String(raw ?? '').trim());
  if (!m) return null;
  let authority = m[2];
  const at = authority.lastIndexOf('@');
  if (at >= 0) authority = authority.slice(at + 1);
  if (authority.startsWith('[')) {
    const end = authority.indexOf(']');
    if (end < 0) return null;
    return authority.slice(1, end).toLowerCase();
  }
  const colon = authority.indexOf(':');
  return (colon >= 0 ? authority.slice(0, colon) : authority).toLowerCase();
}

/** Whether the agent may fetch this URL: http/https and a PUBLIC host
 *  only (no loopback, RFC1918 private, link-local, 0.0.0.0, ::1, or
 *  .local/.internal/.localhost names). */
export function isFetchableUrl(raw: string): boolean {
  const host = fetchHost(raw);
  if (!host) return false;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return false;
  }
  if (host === '::1' || host === '0:0:0:0:0:0:0:1' || host === '0.0.0.0') return false;
  if (host.includes(':')) {
    // IPv6 literal — block link-local (fe80) and unique-local (fc/fd)
    if (host.startsWith('fe80') || host.startsWith('fc') || host.startsWith('fd')) return false;
    return true;
  }
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a === 127 || a === 10 || a === 0) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 169 && b === 254) return false;
  }
  return true;
}

/** HTML → plain text: strip script/style/noscript/comments, then tags,
 *  decode the common entities, collapse whitespace. */
export function htmlToText(html: string): string {
  let s = String(html ?? '');
  s = s.replace(/<script[\s\S]*?<\/script>/gi, ' ');
  s = s.replace(/<style[\s\S]*?<\/style>/gi, ' ');
  s = s.replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<[^>]+>/g, ' ');
  s = s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
  return s.replace(/\s+/g, ' ').trim();
}

/** The web_fetch result line: the URL + the capped text. */
export function formatFetchResult(
  url: string,
  body: string,
  cap: number = WEB_FETCH_MAX_CHARS,
): string {
  const text = htmlToText(body).slice(0, cap);
  return `${url} → ${text}`;
}
