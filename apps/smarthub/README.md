# Smarthub

The Root My Android smarthub splash — a single centered "Coming Soon" in the
brand's Orbitron display face. Vue 3 + Vite + Tailwind CSS v4 (the same
`tailwindcss` 4.3.3 + `@tailwindcss/vite` toolchain as `apps/web`).

- **Live:** https://smarthub.rootmyandroid.com (alias: https://hub.rootmyandroid.com)
- **Deploy:** Cloudflare Pages project `rma-smarthub` (Direct Upload from the
  VM — no Git build): `pnpm --filter rootmyandroid-smarthub build` →
  `wrangler pages deploy apps/smarthub/dist --project-name rma-smarthub --branch master`.
- **Design:** the neon trio (`--color-cyber-cyan` #00f0ff, `--color-cyber-magenta`
  #ff2a6d, `--color-cyber-yellow` #fcee0a) + the self-hosted Orbitron
  (`public/fonts/orbitron-latin-var.woff2`, copied from `apps/web/public/fonts`)
  mirror the main site's cyberpunk ink; no third-party font requests.
