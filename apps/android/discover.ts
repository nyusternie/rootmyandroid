/**
 * apps/android/discover.ts — the DISCOVER screen's pure core (owner order
 * 2027-01-01: the EXPLORE tab becomes DISCOVER — "an infinite scrolling
 * social feed" with "a web browser (modal) to view (external) links").
 *
 * Parses the site's /discover.json feed manifest (src/pages/discover.json.ts
 * in apps/web — the Why Root? solutions, guides, kernels and promo films),
 * pages through it (the list loops so the scroll never ends), and keeps
 * the pure URL helper (the feed's own links open in the in-app browser —
 * the URL-entry panel was removed 2027-01-01 by owner order).
 *
 * PURE by design — NO react-native import (the telemetry.ts doctrine):
 * every branch is fixture-testable in jest.
 *
 * @format
 */

export const DISCOVER_FEED_URL = 'https://rootmyandroid.com/discover.json';
export const DISCOVER_PAGE_SIZE = 5;

export type DiscoverFeedKind = 'why' | 'guide' | 'kernel' | 'promo';

export interface DiscoverFeedItem {
  id: string;
  kind: DiscoverFeedKind;
  title: string;
  text: string;
  image: string;
  url: string;
  date: string | null;
}

const KINDS: DiscoverFeedKind[] = ['why', 'guide', 'kernel', 'promo'];

/** Parse GET /discover.json ({ ok, count, items }). Non-conforming rows
 *  are skipped — never invented. */
export function parseDiscoverFeed(data: unknown): DiscoverFeedItem[] {
  const raw = (data as { items?: unknown } | null)?.items;
  if (!Array.isArray(raw)) return [];
  const out: DiscoverFeedItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    const id = typeof row.id === 'string' ? row.id : '';
    const title = typeof row.title === 'string' ? row.title : '';
    const url = typeof row.url === 'string' ? row.url : '';
    const kind = String(row.kind ?? '') as DiscoverFeedKind;
    if (!id || !title || !url || !KINDS.includes(kind)) continue;
    out.push({
      id,
      kind,
      title,
      text: typeof row.text === 'string' ? row.text : '',
      image: typeof row.image === 'string' ? row.image : '',
      url,
      date: typeof row.date === 'string' && row.date ? row.date : null,
    });
  }
  return out;
}

/** The next feed page: slices `size` items from `cursor` and loops back
 *  to the start at the end of the list, so the scroll never runs out.
 *  Returns the new cursor (always within 0..items.length-1 for a non-
 *  empty list). */
export function nextFeedPage<T>(items: T[], cursor: number, size: number): { page: T[]; cursor: number } {
  if (items.length === 0 || size <= 0) return { page: [], cursor: 0 };
  const start = ((cursor % items.length) + items.length) % items.length;
  const page: T[] = [];
  for (let i = 0; i < size; i++) page.push(items[(start + i) % items.length]);
  return { page, cursor: (start + size) % items.length };
}

/** Normalize the browser address input: trim, add https:// when no
 *  scheme is given, accept http(s) only. Returns null for anything else
 *  (the caller shows the invalid-URL note). */
export function normalizeBrowserUrl(input: string): string | null {
  const raw = String(input ?? '').trim();
  if (!raw) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname || !u.hostname.includes('.')) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** The host shown in the browser modal's title bar. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
