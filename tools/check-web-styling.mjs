// tools/check-web-styling.mjs — CI gate for AGENTS.md hard rules 7 + 14.
// Rule 7 ("Web styling is 100% Tailwind", owner ruling 2026-11-08). Fails
// the build if apps/web sources contain:
//   - <style> blocks (scoped or global) in .astro files
//   - static inline style="..." attributes
//   - style={...} expressions that do NOT carry a CSS custom property
//     (the one sanctioned dynamic-value escape hatch: set --vars, consume
//     them with arbitrary-value utilities like max-w-(--profile-img-w))
// Runtime `.style.*` writes in client scripts (e.g. scan.ts's SVG gauge)
// are allowed — only static markup styling is gated.
// Rule 14 ("Text readability floor", owner ruling 2026-12-09 — text colors
// come ONLY from the @theme token ladder ink > body > dim > faint;
// placeholders ride text-faint, one tier below input text). Also fails
// the build on ANY of these, in ALL apps/web content including .md:
//   - a retired grey hex (both owner-rejected generations + the light-tier
//     legacy values — theme hexes live ONLY in global.css)
//   - ANY hand-rolled hex color outside the brand allowlist below
//   - Tailwind default-palette greys (gray/slate/zinc/neutral/stone)
//   - opacity-dimmed text (text-<tier>/<n> re-creates a retired grey)
//   - text-black (invisible on the dark theme)
// Run: node tools/check-web-styling.mjs   (wired into root `pnpm check`)

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../apps/web/src', import.meta.url))
const EXTENSIONS = new Set(['.astro', '.ts', '.tsx']) // rule 7 + rule 14
const RULE14_ONLY_EXTENSIONS = new Set(['.md']) // content collections: rule 14 (guides may quote HTML in code fences — style-attribute checks stay off .md)

// ── Rule 14 constants ────────────────────────────────────────────────
const RETIRED_GREY_HEXES = new Set([
  '9aa3ad', '8b95a3', // rejected 2026-12-09 first (WCAG-passing, owner-rejected)
  '6b7280', '5b6673', // light-theme legacy greys (global.css light block only)
  'c0cad6', 'b1bcc9', // rejected 2026-12-09 second pass (still too poor)
  'ccd4de', // first-pass body, superseded
])
// Hex colors allowed OUTSIDE global.css (inventory verified complete
// 2026-12-09): Base.astro's inline brand robot SVGs (Android green
// #3ddc84 is the brand canon color; cape red, halo gold, page-black
// fills) + the theme-color meta tags (#0d0f12 dark / #f7f8fa light),
// and deposit.ts's confetti particle hues (runtime graphics, not text).
const HEX_ALLOWLIST = new Set([
  '3ddc84', 'e23a3a', 'f7d154', '0d0f12', 'f7f8fa',
  'ef4444', 'eab308', 'a855f7', '3d9df2', '22c55e',
  // M3 surfaces (2026-12-20 migration): theme-color metas + the Base.astro
  // brand-SVG eye fills, both tracking the m3Dark/m3Light surface hexes.
  '101510', 'f6fbf3',
])
const HEX_COLOR_RE = /#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/gi
const GREY_FAMILY_RE = /\b(?:text|bg|border|divide|ring|fill|stroke|shadow|outline|decoration|from|to|via)-(?:gray|slate|zinc|neutral|stone)-\d{1,3}\b/gi
const DIMMED_TEXT_RE = /\btext-(?:white|ink|body|dim|faint)\/\d{1,3}\b/gi
const TEXT_BLACK_RE = /\btext-black\b/g

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) yield* walk(path)
    else if (EXTENSIONS.has(entry.slice(entry.lastIndexOf('.')))) yield { path, rule7: true }
    else if (RULE14_ONLY_EXTENSIONS.has(entry.slice(entry.lastIndexOf('.')))) yield { path, rule7: false }
  }
}

const violations = []
for (const entry of walk(root)) {
  const { path: file, rule7 } = entry
  const rel = relative(process.cwd(), file)
  const lines = readFileSync(file, 'utf8').split('\n')
  lines.forEach((line, i) => {
    const at = `${rel}:${i + 1}`
    if (rule7) {
      if (/<style[\s>]/.test(line)) {
        violations.push(`${at}: <style> block — use Tailwind utilities / global.css @layer classes`)
      }
      // style="..." is banned UNLESS the value is template-interpolated
      // (${...}) — i.e. a runtime-computed dynamic value (the sanctioned
      // exception, e.g. scan.ts's SVG gauge stroke-dasharray).
      const staticStyle = line.match(/style="([^"]*)"/)
      if (staticStyle && !staticStyle[1].includes('${')) {
        violations.push(`${at}: static style="..." attribute — use Tailwind utilities`)
      }
      // style={...} is allowed ONLY when it sets a CSS custom property (--)
      const expr = line.match(/style=\{[^}]*\}/)
      if (expr && !expr[0].includes('`--') && !expr[0].includes("'--") && !expr[0].includes('"--')) {
        violations.push(
          `${at}: style={...} must only set a CSS custom property (--var) consumed by a utility`
        )
      }
    }

    // ── Rule 14 checks (ALL files: markup, scripts, content .md) ─────
    for (const m of line.matchAll(HEX_COLOR_RE)) {
      const hex = m[1].toLowerCase()
      if (RETIRED_GREY_HEXES.has(hex)) {
        violations.push(`${at}: retired grey hex #${hex} (AGENTS.md rule 14) — use a text token (ink/body/dim/faint)`)
      } else if (!HEX_ALLOWLIST.has(hex)) {
        violations.push(`${at}: hand-rolled hex color #${hex} (AGENTS.md rule 14) — colors come from global.css @theme tokens only (allowlisted exceptions: Base.astro brand SVG + theme-color meta, deposit.ts confetti)`)
      }
    }
    if (GREY_FAMILY_RE.test(line)) {
      violations.push(`${at}: Tailwind default-palette grey (AGENTS.md rule 14) — use a token utility (text-dim, text-faint, bg-inset, border-line, …)`)
    }
    GREY_FAMILY_RE.lastIndex = 0
    if (DIMMED_TEXT_RE.test(line)) {
      violations.push(`${at}: opacity-dimmed text (AGENTS.md rule 14) — dimming a token re-creates a retired grey; use a full-opacity tier`)
    }
    DIMMED_TEXT_RE.lastIndex = 0
    if (TEXT_BLACK_RE.test(line)) {
      violations.push(`${at}: text-black (AGENTS.md rule 14) — invisible on the dark theme; use a token tier`)
    }
  })
}

if (violations.length > 0) {
  console.error(`check-web-styling: ${violations.length} violation(s) of AGENTS.md rules 7/14:\n`)
  for (const v of violations) console.error(`  ${v}`)
  console.error('\nAll apps/web styling must flow through Tailwind (rule 7); text colors must')
  console.error('come from the @theme token ladder — no hand-rolled greys, no opacity-dimmed')
  console.error('text, no default-palette greys (rule 14).')
  process.exit(1)
}
console.log('check-web-styling: OK — 100% Tailwind (rule 7) + text tokens on the readability floor (rule 14)')
