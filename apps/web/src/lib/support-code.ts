// src/lib/support-code.ts — pure resume-code helpers for the support widget
// (src/scripts/support.ts), A0 visitor reply visibility
// (docs/HANDOFF-2026-12-09-support-emails-web.md §2). The visitor poll needs
// BOTH the conversation id (32-hex, URL path — the API route regex
// /^\/support\/conversations\/([0-9a-f]{32})\/messages$/, rootmyandroid-api
// src/index.js) and the bearer token (64-hex, x-support-token header), so
// the save-your-code affordance hands the visitor ONE string: id ++ token
// (96 hex chars). parseResumeCode() accepts the pasted form leniently
// (case-insensitive; internal whitespace and hyphens stripped) and returns
// the split pair, or null for anything that cannot be that code.
// A2/A3 (owner ruling 2026-12-09, smoke-test session): the reply email
// also carries the 64-hex resume TOKEN as a pasteable code —
// parseResumeToken() accepts that shape (same lenient stripping) so the
// widget's recovery input takes EITHER form; the token exchanges via
// POST /v1/support/resume instead of probing the poll route. Pure
// functions — fixture-tested in support-code.test.ts (CI has no widget
// DOM).

export interface ResumeSession {
  id: string
  token: string
}

const CONVERSATION_ID_HEX = 32
const TOKEN_HEX = 64
// One combined 96-hex block — no separators in the canonical form.
const RESUME_CODE_RE = new RegExp(`^[0-9a-f]{${CONVERSATION_ID_HEX + TOKEN_HEX}}$`, 'i')

export function resumeCodeFrom(id: string, token: string): string {
  return `${id}${token}`
}

export function parseResumeCode(raw: string): ResumeSession | null {
  const compact = raw.replace(/[\s-]/g, '').toLowerCase()
  if (!RESUME_CODE_RE.test(compact)) return null
  return {
    id: compact.slice(0, CONVERSATION_ID_HEX),
    token: compact.slice(CONVERSATION_ID_HEX),
  }
}

// The 64-hex resume token from an A2 reply email (link + code, owner
// ruling 2026-12-09). Distinct from the 96-hex save-code: a token alone
// addresses no conversation — it exchanges server-side instead.
const RESUME_TOKEN_RE = new RegExp(`^[0-9a-f]{${TOKEN_HEX}}$`, 'i')

export function parseResumeToken(raw: string): string | null {
  const compact = raw.replace(/[\s-]/g, '').toLowerCase()
  return RESUME_TOKEN_RE.test(compact) ? compact : null
}
