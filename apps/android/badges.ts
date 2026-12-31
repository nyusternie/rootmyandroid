// apps/android/badges.ts — the badge & stars wire (POST /v1/badges):
// the code-owned 14-badge catalog + the account's server-derived
// progress (api handoff 2026-12-31 §5,
// docs/HANDOFF-2026-12-31-api-badges-d1.md). Pure module — jest-pinned;
// the screen owns paint + fetch.
//
// The clients render FROM the wire and NEVER hardcode badge objectives:
// the catalog owns names/ladders/max_stars. Placeholder art is keyed by
// badge id in ONE fixed slot — the media team's real SVGs swap in per
// badge with zero layout change (owner ruling 2026-12-31: placeholder
// graphics first; the greyed state is a programmatic treatment, never a
// second asset).
//
// Wire: POST /v1/badges { account_number } →
//   { ok: true,
//     catalog: [{ id, name, max_stars, rungs: [objective, ...] }, ...],
//     progress: [{ badge_id, stars, unlocked, unlock_ts }, ...] }
// Non-conforming shapes → null (the screen renders the honest pending
// line, never invented progress).

export interface BadgeCatalogEntry {
  id: string;
  name: string;
  maxStars: number;
  ladder: string[];
}

export interface BadgeProgressEntry {
  badgeId: string;
  stars: number;
  unlocked: boolean;
  unlockTs: number | null;
}

export interface BadgeView extends BadgeCatalogEntry {
  stars: number;
  unlocked: boolean;
  unlockTs: number | null;
}

export interface BadgeWire {
  catalog: BadgeCatalogEntry[];
  progress: BadgeProgressEntry[];
}

/** The ladder text per star: strings pass through; object rows take the
 *  first string label field the wire carries. Empty entries drop. */
function ladderOf(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim() !== '') {
      out.push(item.trim());
    } else if (typeof item === 'object' && item !== null) {
      const o = item as Record<string, unknown>;
      const text = o.label ?? o.text ?? o.objective ?? o.desc ?? o.description ?? o.title;
      if (typeof text === 'string' && text.trim() !== '') out.push(text.trim());
    }
  }
  return out;
}

/** Parse the GET /v1/badges wire. Requires ok + a non-empty catalog —
 *  anything else is null (honest pending, never mock progress). */
export function parseBadges(body: unknown): BadgeWire | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return null;
  if (!Array.isArray(b.catalog)) return null;
  const catalog: BadgeCatalogEntry[] = [];
  for (const raw of b.catalog) {
    if (typeof raw !== 'object' || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const id =
      typeof r.id === 'string'
        ? r.id.trim()
        : typeof r.badge_id === 'string'
          ? r.badge_id.trim()
          : '';
    const name = typeof r.name === 'string' ? r.name.trim() : '';
    const maxRaw = typeof r.max_stars === 'number' ? r.max_stars : Number(r.max_stars);
    const maxStars = Number.isFinite(maxRaw) && maxRaw > 0 ? Math.floor(maxRaw) : 0;
    if (id === '' || name === '' || maxStars === 0) continue;
    catalog.push({ id, name, maxStars, ladder: ladderOf(r.rungs ?? r.ladder ?? r.objectives) });
  }
  if (catalog.length === 0) return null;
  const progress: BadgeProgressEntry[] = [];
  if (Array.isArray(b.progress)) {
    for (const raw of b.progress) {
      if (typeof raw !== 'object' || raw === null) continue;
      const r = raw as Record<string, unknown>;
      const badgeId =
        typeof r.badge_id === 'string'
          ? r.badge_id.trim()
          : typeof r.id === 'string'
            ? r.id.trim()
            : '';
      if (badgeId === '') continue;
      const starsRaw = typeof r.stars === 'number' ? r.stars : Number(r.stars);
      const stars = Number.isFinite(starsRaw) && starsRaw > 0 ? Math.floor(starsRaw) : 0;
      const unlocked = r.unlocked === true || r.unlocked === 1;
      // unlock_ts travels as a numeric string (or null) on the wire.
      const unlockRaw =
        typeof r.unlock_ts === 'number'
          ? r.unlock_ts
          : typeof r.unlock_ts === 'string' && /^\d+$/.test(r.unlock_ts.trim())
            ? Number(r.unlock_ts)
            : NaN;
      const unlockTs = Number.isFinite(unlockRaw) ? unlockRaw : null;
      progress.push({ badgeId, stars, unlocked, unlockTs });
    }
  }
  return { catalog, progress };
}

/** Join the catalog with the account's progress (catalog order). Stars
 *  clamp to [0, maxStars]; unlocked is the server flag OR MAX stars. */
export function mergeBadges(wire: BadgeWire): BadgeView[] {
  const byId = new Map(wire.progress.map((p) => [p.badgeId, p]));
  return orderBadges(
    wire.catalog.map((c) => {
      const p = byId.get(c.id);
      const stars = Math.min(c.maxStars, Math.max(0, p?.stars ?? 0));
      const unlocked = p?.unlocked === true || stars >= c.maxStars;
      return { ...c, stars, unlocked, unlockTs: p?.unlockTs ?? null };
    }),
  );
}

/** The grid order: the catalog order with The Follow pinned into the
 *  TOP5 badges (owner order 2026-12-31 — the gated Follow card lives at
 *  index 4; when the wire already carries it in the top five the
 *  catalog order stands). */
export function orderBadges(views: BadgeView[]): BadgeView[] {
  const idx = views.findIndex((b) => b.id === 'follow');
  if (idx < 5) return views;
  const out = [...views];
  const [follow] = out.splice(idx, 1);
  out.splice(4, 0, follow);
  return out;
}

/** The next objective for a badge (the ladder step after the earned
 *  stars) — null at MAX or when the ladder is short. */
export function nextObjective(badge: BadgeView): string | null {
  if (badge.unlocked) return null;
  const step = badge.ladder[badge.stars];
  return typeof step === 'string' && step !== '' ? step : null;
}

/** Unlocked badges not yet celebrated on this device — the "+1 GURU"
 *  toast moment fires once per badge per device (the celebrated ids are
 *  persisted in prefs; pure list math here). */
export function newlyUnlocked(badges: BadgeView[], celebrated: string[]): BadgeView[] {
  const seen = new Set(celebrated);
  return badges.filter((b) => b.unlocked && !seen.has(b.id));
}

/** The persisted celebration list (JSON array of badge ids) → ids. */
export function parseCelebrated(raw: string | null | undefined): string[] {
  if (typeof raw !== 'string' || raw === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** The persisted celebration list after a render: the existing ids plus
 *  the freshly celebrated ones (deduped, serialized for setPref). */
export function mergeCelebrated(current: string[], ids: string[]): string[] {
  const out = [...current];
  for (const id of ids) if (!out.includes(id)) out.push(id);
  return out;
}

export interface BadgeArt {
  glyph: string;
  tintClass: string;
}

// PLACEHOLDER ART (owner ruling 2026-12-31: all 14 badges ship with
// placeholder graphics first; the media team's real SVGs land per badge
// in the same fixed slot — zero layout change). Keyed by the catalog's
// badge id; an unknown id falls back to the neutral star glyph.
const BADGE_ART: Record<string, BadgeArt> = {
  scanner: { glyph: '🛡', tintClass: 'text-cyberCyan' },
  first_steps: { glyph: '🌱', tintClass: 'text-primary' },
  rooted: { glyph: '🏆', tintClass: 'text-cyberYellow' },
  scholar: { glyph: '📖', tintClass: 'text-cyberCyan' },
  guru_student: { glyph: '🤖', tintClass: 'text-cyberMagenta' },
  hands_free: { glyph: '⚡', tintClass: 'text-cyberYellow' },
  backup_believer: { glyph: '☁️', tintClass: 'text-cyberCyan' },
  bridge: { glyph: '🔗', tintClass: 'text-primary' },
  evangelist: { glyph: '🌟', tintClass: 'text-cyberYellow' },
  collector: { glyph: '📱', tintClass: 'text-cyberCyan' },
  path_finder: { glyph: '🧭', tintClass: 'text-cyberMagenta' },
  patron: { glyph: '💎', tintClass: 'text-cyberYellow' },
  under_hood: { glyph: '🦾', tintClass: 'text-cyberCyan' },
  follow: { glyph: '📣', tintClass: 'text-cyberMagenta' },
};

export function badgeArt(id: string): BadgeArt {
  return BADGE_ART[id] ?? { glyph: '★', tintClass: 'text-cyberCyan' };
}
