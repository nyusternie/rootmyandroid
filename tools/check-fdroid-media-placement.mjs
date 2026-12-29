// tools/check-fdroid-media-placement.mjs — CI gate for the F-Droid media
// placement law (owner order 2026-12-29, born from the fdroiddata
// !64791 incident: a screenshots-only MR was opened at 04:50Z without
// the owner's GO and closed by the maintainer at 10:45Z — "Don't add screenshots
// here." — putting 10 PNGs at metadata/com.rootmyandroid/en-US/
// phoneScreenshots/ in fdroiddata, a directory that repo has NEVER
// tracked and whose own docs forbid: "screenshots may not be added to
// the fdroiddata repository").
//
// THE LAW this machine enforces: F-Droid phone screenshots exist in
// EXACTLY TWO trees in THIS repo —
//   1. fastlane/metadata/android/<locale>/phoneScreenshots/   (the F-Droid
//      import source — their buildserver scans the app's source repo at
//      build time; this is the ONLY delivery channel to f-droid.org)
//   2. apps/android/metadata/com.rootmyandroid/<locale>/phoneScreenshots/
//      (the Play Console tree, uploaded manually at a cut)
// Any Screenshots-style media directory or store-graphic file anywhere
// else in the tracked tree = FAIL. A fdroiddata-shaped path
// (metadata/<applicationId>/<locale>/…) carrying screenshots = FAIL
// wherever it appears — that is the exact shape of the incident.
//
// The gate also inspects the LOCAL fdroiddata clone (rule 13a preflight
// area), when it exists on this host, for the incident's on-disk state:
// sitting on a screenshots-named branch, or an en-US screenshots dir in
// its working tree. Absent clone (e.g. on CI) = graceful skip.
//
// Wired into root `pnpm check` → red check = red CI = the push never
// deploys. Guardrails are prose until a machine enforces them; this is
// the machine.
// Run: node tools/check-fdroid-media-placement.mjs

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url))
const FDROIDDATA_PATH =
  process.env.FDROIDDATA_PATH || '/Workspace/fdroiddata'

// The media segments F-Droid's import consumes (fastlane spec) + the
// store-graphic filenames. Anything matching these shapes is F-Droid
// media and must live in one of the two sanctioned roots.
const SCREENSHOT_DIRS = [
  'phoneScreenshots',
  'sevenInchScreenshots',
  'tenInchScreenshots',
  'tvScreenshots',
]
const STORE_GRAPHICS = [
  'featureGraphic',
  'promoGraphic',
  'tvBanner',
]

// The two sanctioned roots (see header). Everything under them — any
// locale — is legal; the same shapes anywhere else are not.
const SANCTIONED_ROOTS = [
  'fastlane/metadata/android/',
  'apps/android/metadata/com.rootmyandroid/',
]

function isScreenshotsDirSegment(segment) {
  return SCREENSHOT_DIRS.includes(segment)
}

function isStoreGraphicName(filename) {
  const base = filename.replace(/\.(png|jpe?g|webp)$/i, '')
  return STORE_GRAPHICS.includes(base)
}

// Classify one tracked path. Returns null when the path is not F-Droid
// media at all (ordinary web/app art, fixtures, docs images, …), 'ok'
// when it is sanctioned media, or a reason string when it violates the
// placement law.
export function classifyFdroidMedia(relPath) {
  const segments = relPath.split('/')
  const filename = segments[segments.length - 1]
  const dirHit = segments.some(isScreenshotsDirSegment)
  const graphicHit = isStoreGraphicName(filename)
  if (!dirHit && !graphicHit) return null // not F-Droid media — out of scope

  const underSanctionedRoot = SANCTIONED_ROOTS.some((root) =>
    relPath.startsWith(root),
  )
  if (underSanctionedRoot) return 'ok'

  // The incident shape: fdroiddata's own layout anywhere in our tree.
  const isFdroiddataShape =
    segments[0] === 'metadata' && segments.length >= 3
  if (dirHit) {
    if (isFdroiddataShape)
      return 'fdroiddata-layout: metadata/<appid>/<locale>/…Screenshots — ' +
        'the fdroiddata repository shape (the !64791 incident path); ' +
        'screenshots may not be added to fdroiddata, and copies of its ' +
        'layout do not belong in this repo'
    return 'screenshots-outside-sanctioned-trees: Screenshots media must ' +
      'live in fastlane/metadata/android/<locale>/ or apps/android/' +
      'metadata/com.rootmyandroid/<locale>/ only'
  }
  return 'store-graphics-outside-sanctioned-trees: store graphics ' +
    '(featureGraphic/promoGraphic/tvBanner) belong in the fastlane or ' +
    'Play metadata trees only'
}

// Scan a list of tracked file paths; returns the violating entries.
export function scanTrackedPaths(paths) {
  return paths
    .map((p) => ({ path: p, verdict: classifyFdroidMedia(p) }))
    .filter((e) => e.verdict !== null && e.verdict !== 'ok')
}

export function listTrackedPaths(cwd) {
  return execFileSync('git', ['ls-files'], { cwd, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
}

// The local fdroiddata clone guard. Returns an array of failure strings
// (empty = clean) plus warnings, for the incident's on-disk states.
export function scanFdroiddataClone(clonePath) {
  const failures = []
  const warnings = []
  if (!existsSync(clonePath)) {
    return { failures, warnings, skipped: true }
  }
  const metaAppDir = path.join(clonePath, 'metadata', 'com.rootmyandroid')
  if (existsSync(metaAppDir)) {
    // screenshots dirs on disk in the clone's working tree
    for (const locale of existsSync(metaAppDir)
      ? readdirSync(metaAppDir)
      : []) {
      for (const d of SCREENSHOT_DIRS) {
        const dir = path.join(metaAppDir, locale, d)
        if (existsSync(dir)) {
          failures.push(
            `fdroiddata working tree carries ` +
              `metadata/com.rootmyandroid/${locale}/${d}/ — screenshots ` +
              `must never be staged in the fdroiddata clone (the !64791 ` +
              `incident state); check the clone out to a clean branch`,
          )
        }
      }
    }
  }
  const branch = execFileSync(
    'git',
    ['rev-parse', '--abbrev-ref', 'HEAD'],
    { cwd: clonePath, encoding: 'utf8' },
  ).trim()
  if (/shot|screenshot/i.test(branch) && branch !== 'master') {
    failures.push(
      `fdroiddata clone is checked out on '${branch}' — a ` +
        `screenshots-named branch is the !64791 incident state; return ` +
        `the clone to master`,
    )
  }
  const localBranches = execFileSync(
    'git',
    ['for-each-ref', '--format=%(refname:short)', 'refs/heads'],
    { cwd: clonePath, encoding: 'utf8' },
  )
    .split('\n')
    .filter(Boolean)
  for (const b of localBranches) {
    if (b !== branch && /shot|screenshot/i.test(b)) {
      warnings.push(
        `fdroiddata clone holds dormant screenshots branch '${b}' ` +
          `(kept as evidence — the closed-MR payload lives in its ref; ` +
          `remove it only by the owner's order)`,
      )
    }
  }
  return { failures, warnings, skipped: false }
}

// CLI guard: run the gate only when executed directly (pnpm check),
// never when the test suite imports the pure functions.
const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isCli) main()

function main() {
  let bad = 0

  const tracked = listTrackedPaths(REPO_ROOT)
  const violations = scanTrackedPaths(tracked)
  for (const v of violations) {
    console.error(`✗ ${v.path}`)
    console.error(`    ${v.verdict}`)
    bad++
  }
  if (bad === 0) {
    console.log(
      `check-fdroid-media-placement: ${tracked.length} tracked files ` +
        `scanned — F-Droid media placement OK (sanctioned trees: ` +
        `fastlane/metadata/android/<locale>/, apps/android/metadata/` +
        `com.rootmyandroid/<locale>/)`,
    )
  }

  const clone = scanFdroiddataClone(FDROIDDATA_PATH)
  if (clone.skipped) {
    console.log(
      `check-fdroid-media-placement: fdroiddata clone not present ` +
        `(${FDROIDDATA_PATH}) — clone guard skipped`,
    )
  } else {
    for (const w of clone.warnings) console.warn(`⚠ ${w}`)
    for (const f of clone.failures) {
      console.error(`✗ fdroiddata clone: ${f}`)
      bad++
    }
    if (clone.failures.length === 0 && clone.warnings.length === 0) {
      console.log(
        `check-fdroid-media-placement: fdroiddata clone clean ` +
          `(on master, no screenshots dirs staged)`,
      )
    }
  }

  if (bad > 0) {
    console.error(
      `\ncheck-fdroid-media-placement: ${bad} placement violation(s). ` +
        `F-Droid screenshots live ONLY in ` +
        `fastlane/metadata/android/<locale>/phoneScreenshots/ and ` +
        `apps/android/metadata/com.rootmyandroid/<locale>/` +
        `phoneScreenshots/ — NEVER in fdroiddata (their docs forbid it) ` +
        `and NEVER anywhere else in this repo.`,
    )
    process.exit(1)
  }
}
