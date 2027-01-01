# Smarthub

The Root My Android smarthub splash — a single centered "Coming Soon" in the
brand's Orbitron display face — plus the **session connect**: the top-right
CONNECT button opens a connect challenge and shows its QR code; the Root My
Android app's scanner claims it with its enrolled Ed25519 key; the page
receives the session token and shows the masked account number + the
synced-devices list. Sessions are the auth — never account numbers.
Vue 3 + Vite + Tailwind CSS v4 (the same `tailwindcss` 4.3.3 +
`@tailwindcss/vite` toolchain as `apps/web`).

- **Live:** https://smarthub.rootmyandroid.com (alias: https://hub.rootmyandroid.com)
- **Deploy:** Cloudflare Pages project `rma-smarthub` (Direct Upload from the
  VM — no Git build): `pnpm --filter rootmyandroid-smarthub build` →
  `wrangler pages deploy apps/smarthub/dist --project-name rma-smarthub --branch master`.
- **Design:** the neon trio (`--color-cyber-cyan` #00f0ff, `--color-cyber-magenta`
  #ff2a6d, `--color-cyber-yellow` #fcee0a) + the self-hosted Orbitron
  (`public/fonts/orbitron-latin-var.woff2`, copied from `apps/web/public/fonts`)
  mirror the main site's cyberpunk ink; no third-party font requests.
- **Sessions API** (`https://rootmyandroid.com/v1/sessions/*`, the SmartHub
  sessions manager in rootmyandroid-api `src/lib/sessions.js`):
  `POST /v1/sessions/connect` (challenge + QR payload) → the app's
  `POST /v1/sessions/connect/<id>/claim` (Ed25519 signature) →
  `GET /v1/sessions/connect/<id>` (poll; the claimed poll returns the
  session token once + the account view) → `GET /v1/sessions/me`
  (`x-session-token`; masked account + synced devices) →
  `POST /v1/sessions/logout`. The QR payload is
  `https://smarthub.rootmyandroid.com/connect?c=<challenge>` — the
  `public/_redirects` SPA fallback lets that URL open the page and resume
  polling.
