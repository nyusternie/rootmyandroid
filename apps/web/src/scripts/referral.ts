// src/scripts/referral.ts — /r referral deep-link landing (referral
// handoff §4). The dynamic /r/<code> URLs rewrite to this page
// (public/_redirects), so the code is read from the ORIGINAL path on the
// client (?code= is a direct-hit fallback). Existing account holders bind
// via POST /v1/referral/bind with source 'link' — the API owns the
// referral_code_entered funnel event, the client never duplicates it.
// New users take the scan/download path and return with a number. The
// ANNOUNCE is held on r.74: no other page links here yet.
import { bindReferral } from '../lib/api.js'

const codeSpots = Array.from(document.querySelectorAll<HTMLElement>('[data-ref-code]'))
const form = document.getElementById('bind-form') as HTMLFormElement | null
const input = document.getElementById('bind-account') as HTMLInputElement | null
const btn = document.getElementById('bind-btn') as HTMLButtonElement | null
const msg = document.getElementById('bind-msg') as HTMLElement | null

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
}

function say(text: string, ok: boolean) {
  if (!msg) return
  msg.hidden = false
  msg.className = ok ? 'small mt-2 mb-0 text-ok' : 'small mt-2 mb-0'
  msg.textContent = text
}

if (code === null) {
  say('This invite link is incomplete — ask for the six-character invite code.', false)
  if (input) input.disabled = true
  if (btn) btn.disabled = true
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (!input || !btn || code === null) return
  const accountNumber = input.value.replace(/\s+/g, '')
  if (!/^\d{16}$/.test(accountNumber)) {
    say('That does not look like a valid 16-digit account number.', false)
    return
  }
  btn.disabled = true
  say('Linking…', false)
  try {
    const res = await bindReferral({ accountNumber, code, source: 'link' })
    if (res.ok) {
      say('Invite linked — rewards will credit both accounts as milestones complete.', true)
    } else if (res.status === 404) {
      say('This invite code is not recognized. Check the link and try again.', false)
    } else if (res.status === 409) {
      say(
        res.data?.error === 'self_referral'
          ? 'This invite code belongs to this account already.'
          : 'This account is already linked to an invite — one invite per account, lifetime.',
        false,
      )
    } else if (res.status === 400) {
      say('That does not look like a valid 16-digit account number.', false)
    } else {
      say('Could not link the invite. Please try again in a moment.', false)
    }
  } catch {
    say('Network error. Is the API reachable?', false)
  } finally {
    btn.disabled = false
  }
})
