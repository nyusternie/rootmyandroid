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
// ALSO gates the 2026-12-23 space-swallow class: in .astro templates a
// newline directly between an inline tag and adjacent text eats the space
// in the built HTML (the "Magiskmodules" incident). See boundaryViolations.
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

// ── Space-swallow boundary detector (2026-12-23 incident: "Magiskmodules") ──
// Astro .astro-template whitespace semantics: a NEWLINE directly separating
// an inline tag (<a|em|strong|code|span|b|i>) from adjacent TEXT swallows the
// space in the rendered HTML ("…<a …>Magisk</a>\n    modules" builds
// "Magiskmodules"). The ONLY safe break is same-line contact at every
// tag↔text boundary, or a break inside a pure text run / inside the tag.
// Three source shapes fail the gate:
//   CLOSE — a line ending in an inline close tag, next line starting with
//           renderable text (the classic swallow);
//   SPLIT — prettier's broken close "</a\n      >" (a lone ">" line whose
//           PREVIOUS line ends in the split close tag) with renderable text
//           after it;
//   OPEN  — a line ending in a text character, next line starting with an
//           inline OPEN tag (the mirror swallow: "…example\n<code>").
// Not flagged (verified non-prose): expression closers / next lines that
// start with { } ) < (the {' '} explicit-space idiom, {expr}, ))}, ) : (,
// comments) — and attr tails (lines ending in \" \} \) are excluded by the
// text-tail pattern). The same-line "Guru<span>" attached-chip idiom never
// breaks across lines, so it cannot trigger.
const INLINE_TAG = '(?:a|em|strong|code|span|b|i)'
const CLOSE_AT_EOL_RE = new RegExp(`</${INLINE_TAG}>[ 	]*$`)
const SPLIT_PREV_RE = new RegExp(`</${INLINE_TAG}[ 	]*$`)
const LONE_GT_RE = /^[ 	]*>[ 	]*$/
const TEXT_HEAD_RE = /^[ 	]*[^ 	<{)}]/
const TEXT_TAIL_RE = /[a-zA-Z0-9;:%.…—→·][ 	]*$/
const OPEN_TAG_HEAD_RE = new RegExp(`^[ 	]*<${INLINE_TAG}[ >]`)

function boundaryViolations(lines, rel) {
  const found = []
  for (let i = 0; i < lines.length - 1; i++) {
    const cur = lines[i]
    const nxt = lines[i + 1]
    if (CLOSE_AT_EOL_RE.test(cur) && TEXT_HEAD_RE.test(nxt)) {
      found.push(`${rel}:${i + 1}: inline close tag at end of line with text on the next line — the newline swallows the space (renders "Tagtext")`)
    } else if (LONE_GT_RE.test(cur) && TEXT_HEAD_RE.test(nxt) && i > 0 && SPLIT_PREV_RE.test(lines[i - 1])) {
      found.push(`${rel}:${i + 1}: split close tag ("</a\n >") with text on the next line — the newline swallows the space (renders "Tagtext")`)
    } else if (TEXT_TAIL_RE.test(cur) && OPEN_TAG_HEAD_RE.test(nxt)) {
      found.push(`${rel}:${i + 1}: text at end of line with an inline open tag on the next line — the newline swallows the space (renders "texttag")`)
    }
  }
  return found
}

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
  // Space-swallow boundary gate (2026-12-23): .astro templates only.
  if (file.endsWith('.astro')) {
    violations.push(...boundaryViolations(lines, rel))
  }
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

// ── GRID LAW gate (2026-12-30): the .panel + .panel stagger ──────────
// A .panel that is a direct cell of a grid/flex container must never
// take the stacked-panel margin — the 2026-12-30 /how-to choice cards
// staggered: the 2nd .panel sat 1.5rem lower than the first because the
// global `.panel + .panel { margin-top }` standard had no reset for the
// new .howto-choices grid. This gate:
//   1. requires the automatic reset in global.css
//      ([class*='grid'] / [class*='flex'] > .panel + .panel);
//   2. scans every .astro template: a grid/flex container holding two or
//      more direct .panel children must be covered — its class contains
//      'grid'/'flex' (auto reset) or global.css carries an explicit
//      .<class> … .panel + .panel reset.
{
  const cssPath = join(root, 'styles/global.css')
  const css = readFileSync(cssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  if (/\.panel\s*\+\s*\.panel\s*\{/.test(css)) {
    const autoGrid = /\[class\*='grid'\]\s*>\s*\.panel\s*\+\s*\.panel/.test(css)
    const autoFlex = /\[class\*='flex'\]\s*>\s*\.panel\s*\+\s*\.panel/.test(css)
    if (!autoGrid || !autoFlex) {
      violations.push(
        "styles/global.css: GRID LAW — the stacked .panel + .panel margin exists but the automatic grid/flex reset is missing (need [class*='grid'] > .panel + .panel and [class*='flex'] > .panel + .panel)"
      )
    }
    // Container classes declared in global.css (subject of @apply grid/flex
    // or display: grid/flex) + the explicit reset classes.
    const containerClasses = new Set()
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const body = m[2]
      if (!/(@apply[^;]*\b(grid|flex)\b)|(display:\s*(grid|flex))/.test(body)) continue
      for (const part of m[1].split(',')) {
        // Only a bare single-class selector (e.g. `.howto-choices { … }`)
        // declares that class as a container — `.site-header > .container`
        // is a scoped layout, not the .container class itself.
        const cm = part.trim().match(/^\.([a-zA-Z][a-zA-Z0-9-]*)$/)
        if (cm) containerClasses.add(cm[1])
      }
    }
    const resetClasses = new Set()
    for (const m of css.matchAll(/([^{}]+)\{[^{}]*@apply mt-0[^{}]*\}/g)) {
      for (const part of m[1].split(',')) {
        if (!/\.panel\s*\+\s*\.panel/.test(part)) continue
        for (const c of part.matchAll(/\.([a-zA-Z][a-zA-Z0-9-]*)/g)) resetClasses.add(c[1])
      }
    }
    const isLayout = (cls) =>
      /(^|\s)(grid|flex)(\s|$)/.test(cls) || /\bgrid-cols-/.test(cls) || cls.split(/\s+/).some((t) => containerClasses.has(t))
    const covered = (cls) => {
      // [class*='grid'] / [class*='flex'] match any class attribute that
      // contains the substring; explicit resets match a class token.
      if (/grid|flex/.test(cls)) return true
      return cls.split(/\s+/).some((t) => resetClasses.has(t))
    }
    const scanPanels = (src, rel) => {
      let s = src
      if (s.startsWith('---')) {
        const e = s.indexOf('\n---', 3)
        if (e > 0) s = s.slice(e + 4)
      }
      const stack = []
      let i = 0
      const n = s.length
      while (i < n) {
        const lt = s.indexOf('<', i)
        if (lt < 0) break
        if (s.startsWith('<!--', lt)) {
          const e = s.indexOf('-->', lt)
          i = e < 0 ? n : e + 3
          continue
        }
        const nx = s[lt + 1]
        if (!nx) break
        if (nx === '/') {
          const gt = s.indexOf('>', lt)
          if (gt < 0) break
          const name = s.slice(lt + 2, gt).trim().toLowerCase()
          while (stack.length && stack[stack.length - 1].name !== name) stack.pop()
          stack.pop()
          i = gt + 1
          continue
        }
        if (!/[A-Za-z]/.test(nx)) {
          i = lt + 1
          continue
        }
        let j = lt + 1
        let q = null
        let depth = 0
        while (j < n) {
          const c = s[j]
          if (q) {
            if (c === q) q = null
          } else if (c === '"' || c === "'") q = c
          else if (c === '{') depth++
          else if (c === '}') depth = Math.max(0, depth - 1)
          else if (c === '>' && depth === 0) break
          j++
        }
        if (j >= n) break
        const raw = s.slice(lt + 1, j)
        const name = (raw.match(/^([A-Za-z][\w-]*)/) || [, ''])[1].toLowerCase()
        const selfClose = raw.trimEnd().endsWith('/')
        const cm = raw.match(/\bclass\s*=\s*"([^"]*)"/) || raw.match(/\bclass\s*=\s*'([^']*)'/) || raw.match(/\bclass:list=\{([^}]*)\}/)
        const cls = cm ? cm[1] || cm[2] || cm[3] || '' : ''
        if (!selfClose) stack.push({ name, cls, panels: 0 })
        if (/(^|\s)panel(\s|$)/.test(cls)) {
          const parent = stack[stack.length - 2]
          if (parent && isLayout(parent.cls)) {
            parent.panels++
            if (parent.panels === 2 && !covered(parent.cls)) {
              const line = s.slice(0, lt).split('\n').length
              violations.push(
                `${rel}:${line}: GRID LAW — a grid/flex container (class="${parent.cls.trim()}") holds sibling .panel cards but is not covered by the .panel + .panel reset (the stacked-panel margin staggers the cards; add its class to the reset selectors in global.css or name it *-grid/*-flex)`
              )
            }
          }
        }
        i = j + 1
      }
    }
    for (const entry of walk(root)) {
      if (!entry.path.endsWith('.astro')) continue
      scanPanels(readFileSync(entry.path, 'utf8'), relative(process.cwd(), entry.path))
    }
  }
}

if (violations.length > 0) {
  console.error(`check-web-styling: ${violations.length} violation(s) of AGENTS.md rules 7/14:\n`)
  for (const v of violations) console.error(`  ${v}`)
  console.error('\nAll apps/web styling must flow through Tailwind (rule 7); text colors must')
  console.error('come from the @theme token ladder — no hand-rolled greys, no opacity-dimmed')
  console.error('text, no default-palette greys (rule 14).')
  process.exit(1)
}
console.log('check-web-styling: OK — 100% Tailwind (rule 7) + text tokens on the readability floor (rule 14) + tag↔text boundaries same-line')
