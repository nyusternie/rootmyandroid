// src/scripts/referral.ts — /r referral deep-link landing (referral
// handoff §4). The dynamic /r/<code> URLs rewrite to this page
// (public/_redirects), so the code is read from the ORIGINAL path on the
// client (?code= is a direct-hit fallback). ACCOUNT-ENTRY IS
// /account-ONLY (owner ruling 2026-12-22): this page takes NO account
// input — the CTA carries the code to /account?invite=<code>, and the
// bind runs there after the sanctioned sign-in (lookup/create).
const codeSpots = Array.from(document.querySelectorAll<HTMLElement>('[data-ref-code]'))
const cta = document.getElementById('bind-cta') as HTMLAnchorElement | null

// The _redirects rewrite keeps the original /r/<code> path client-side.
function codeFromLocation(): string | null {
  const seg = location.pathname.split('/').filter(Boolean)[1]
  const q = new URLSearchParams(location.search).get('code')
  const raw = (seg ?? q ?? '').trim().toUpperCase()
  return raw !== '' ? raw : null
}

const code = codeFromLocation()
if (code !== null) {
  for (const spot of codeSpots) spot.textContent = code
  // The invite rides the link; account.ts consumes ?invite= after the
  // visitor looks up (or creates) their account on the sanctioned page.
  if (cta) cta.href = `/account?invite=${encodeURIComponent(code)}`
} else if (cta) {
  // Incomplete link: the CTA is inert (utilities per rule 7) — an
  // honest dead end, never a wrong bind.
  cta.classList.add('pointer-events-none', 'opacity-50')
  cta.setAttribute('aria-disabled', 'true')
}

export {}
