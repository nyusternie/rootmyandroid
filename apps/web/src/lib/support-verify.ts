// src/lib/support-verify.ts — pure one-time-code helper for the support
// widget's A1 verify-email step (docs/HANDOFF-2026-12-09-support-emails-api.md
// §2). The API mails a one-time 32-hex code — it travels ONLY by mail,
// never in any API response — and POST .../email/verify accepts exactly
// that shape (rootmyandroid-api src/lib/support.js verifyConversationEmail).
// parseVerifyCode() accepts the pasted form leniently (case-insensitive;
// internal whitespace and hyphens stripped) and returns the compact code,
// or null for anything that cannot be it. Pure functions — fixture-tested
// in support-verify.test.ts (CI has no widget DOM).

const VERIFY_CODE_RE = /^[0-9a-f]{32}$/

export function parseVerifyCode(raw: string): string | null {
  const compact = raw.replace(/[\s-]/g, '').toLowerCase()
  return VERIFY_CODE_RE.test(compact) ? compact : null
}
