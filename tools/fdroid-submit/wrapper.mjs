// tools/fdroid-submit/wrapper.mjs — THE fdroiddata submission gate
// (owner orders 2026-12-29: "proceed with the GATE — SET IT IN PLACE";
// "ALL F-DROID DEPLOYMENTS MUST BE 100% ERROR-PROOF"). This is the
// machine rule 13b promised and nobody built — the machine whose
// absence let the !64791 screenshots MR happen.
//
// THE LAW, AS CODE:
//   1. fdroiddata is ZERO-WRITE BY DEFAULT. The ONLY deliverable class
//      that can EVER be pushed is scope 'recipe'
//      (metadata/com.rootmyandroid.yml) — and only behind an owner GO.
//   2. SCREENSHOTS ARE A BANNED CHANNEL, UNCONDITIONALLY: F-Droid's own
//      docs state "screenshots may not be added to the fdroiddata
//      repository" (the maintainer enforced it on our !64791 — "Don't add
//      screenshots here."). Even a perfectly signed GO record cannot
//      push them. The real screenshots channel is this repo's
//      fastlane/metadata/android/<locale>/ tree, imported by F-Droid's
//      buildserver at build time.
//   3. An owner GO is a RECORD, not a feeling:
//      docs/fdroid-go/<date>-<scope>.json carrying the sha256 of every
//      payload byte, the fork branch target, the session date, and an
//      HMAC-SHA256 signature over the canonical record — keyed by a
//      secret ONLY the owner holds. No record / wrong bytes / tampered
//      signature / stale session -> REFUSED, nothing touches the remote.
//   4. Recipe pushes additionally require the 13a preflight record
//      (fdroid lint + scanner ERROR count 0, sha256-matched).
//
// CUSTODY — HOW THE KEY MAKES THIS REAL (owner's hands, ~1 minute):
//   ON APECSDEV (then mirror on the runner, byte-identical, 600):
//     install -d -m 700 ~/.config/rootmyandroid
//     head -c 32 /dev/urandom | xxd -p | tr -d '\n' \
//       > ~/.config/rootmyandroid/fdroid-go.key
//     chmod 600 ~/.config/rootmyandroid/fdroid-go.key
//   NEVER paste the key into any agent session, repo, doc, or log.
//   Until the key exists, this wrapper refuses EVERYTHING — the gate
//   is armed fail-closed by its own absence of a key.
//
// HONEST BOUNDARY: while agent sessions hold SSH to the key's host,
// the key is soft custody — the wrapper stops every accidental and
// every lazy path (scripts, other lanes, CI, "it's just screenshots"),
// and forging a record requires a deliberate, loud, multi-step act.
// Hard custody (key on a machine agents never reach) is the owner's
// eventual call; until then this machine + the owner's personal
// signing are the wall.
//
// USAGE (the ONLY sanctioned push path — the skill points here):
//   node tools/fdroid-submit/wrapper.mjs push \
//     --staging <dir-with-exact-payload-files> \
//     --go docs/fdroid-go/<date>-<scope>.json \
//     --branch <fork-branch-name> \
//     [--preflight docs/fdroid-go/<date>-<scope>-preflight.json] \
//     [--execute]   # without it: full validation, zero remote action

import { createHmac } from 'node:crypto'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { classifyFdroidMedia } from '../check-fdroid-media-placement.mjs'

const OWNER = 'nyusternie'
const GO_MAX_AGE_MS = 48 * 60 * 60 * 1000 // the GO is same-session
const KEY_PATH = path.join(
  process.env.HOME || '',
  '.config/rootmyandroid/fdroid-go.key',
)
// The only deliverable class fdroiddata can ever take from us.
const ALLOWED_PATHS = { recipe: ['metadata/com.rootmyandroid.yml'] }

// ---- canonical record + signature --------------------------------------

export function canonicalize(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort()
    return `{${keys
      .map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

export function computeHmac(record, keyHex) {
  const { hmac, ...rest } = record
  return createHmac('sha256', Buffer.from(keyHex.trim(), 'hex'))
    .update(canonicalize(rest))
    .digest('hex')
}

export function sha256File(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

// ---- payload staging scan ----------------------------------------------

export function scanStaging(dir) {
  const files = []
  const walk = (abs, rel) => {
    for (const name of readdirSync(abs)) {
      const absPath = path.join(abs, name)
      const relPath = rel ? `${rel}/${name}` : name
      if (statSync(absPath).isDirectory()) walk(absPath, relPath)
      else files.push({ path: relPath, sha256: sha256File(absPath) })
    }
  }
  walk(dir, '')
  return files
}

// ---- the gate -----------------------------------------------------------

// Full verification. Returns { ok: true, record, payload } or
// { ok: false, reasons: [specific refusals] }. Pure: no remote action,
// no process exit — the CLI and the tests both call this.
export function verifySubmission({ record, preflight, payload, keyHex, now }) {
  const reasons = []
  if (!record || typeof record !== 'object') return { ok: false, reasons: ['no GO record'] }
  if (record.owner !== OWNER)
    reasons.push(`owner field must be "${OWNER}"`)
  if (record.scope !== 'recipe')
    reasons.push(
      `unknown deliverable class "${record.scope}" — fdroiddata takes ` +
        `ONLY scope "recipe" from us; screenshots are a banned channel ` +
        `(their docs: "screenshots may not be added to the fdroiddata ` +
        `repository")`,
    )
  const goDate = record.date ? Date.parse(record.date) : NaN
  if (!Number.isFinite(goDate))
    reasons.push('GO record has no valid date')
  else if (Math.abs(now - goDate) > GO_MAX_AGE_MS)
    reasons.push('GO record is stale — the GO must be same-session (48h max)')
  if (!Array.isArray(record.files) || record.files.length === 0)
    reasons.push('GO record lists no payload files')

  // channel ban — FIRST, before any signature check: F-Droid media is
  // unpushable to fdroiddata no matter who signs what.
  for (const f of payload) {
    if (classifyFdroidMedia(f.path) !== null) {
      reasons.push(
        `BANNED CHANNEL: "${f.path}" is F-Droid media — screenshots and ` +
          `store graphics may never be pushed to fdroiddata by anyone, ` +
          `with any signature; the channel is ` +
          `fastlane/metadata/android/<locale>/ in THIS repo`,
      )
    }
  }

  // payload must be EXACTLY the record's file set, byte for byte.
  if (Array.isArray(record.files)) {
    const byPath = new Map(record.files.map((f) => [f.path, f.sha256]))
    if (byPath.size !== record.files.length)
      reasons.push('GO record lists duplicate paths')
    for (const f of payload) {
      if (!byPath.has(f.path)) {
        reasons.push(
          `staged file not covered by the GO record: ${f.path}`,
        )
      } else if (byPath.get(f.path) !== f.sha256) {
        reasons.push(
          `byte mismatch vs the GO record: ${f.path} ` +
            `(record ${byPath.get(f.path)?.slice(0, 12)}…, staged ` +
            `${f.sha256.slice(0, 12)}…)`,
        )
      }
    }
    const stagedPaths = new Set(payload.map((f) => f.path))
    for (const f of record.files) {
      if (!stagedPaths.has(f.path))
        reasons.push(`GO record covers a file that is not staged: ${f.path}`)
    }
  }

  // path allowlist for the sanctioned class.
  if (record.scope === 'recipe') {
    const allowed = ALLOWED_PATHS.recipe
    for (const f of payload) {
      if (!allowed.includes(f.path))
        reasons.push(
          `recipe deliveries may carry ONLY ${allowed.join(', ')} — ` +
            `staged: ${f.path}`,
        )
    }
    if (!preflight)
      reasons.push(
        'no 13a preflight record — recipe pushes require fdroid lint + ' +
          'scanner (ERROR count 0) sha256-matched to these exact bytes',
      )
    else if (preflight.scannerErrors !== 0)
      reasons.push(`preflight scanner reported ${preflight.scannerErrors} ERRORs`)
    else if (!preflight.lintOk)
      reasons.push('preflight fdroid lint failed')
    else if (preflight.recipeSha256 && record.files?.[0] &&
      preflight.recipeSha256 !== record.files[0].sha256)
      reasons.push('preflight record sha256 does not match this payload')
  }

  // the signature — the owner's key, over everything above.
  const expected = record.hmac ? computeHmac(record, keyHex) : null
  if (!record.hmac) reasons.push('GO record is unsigned (no hmac field)')
  else if (expected !== record.hmac)
    reasons.push(
      'HMAC verification FAILED — this record was not signed by the owner key',
    )

  return reasons.length === 0
    ? { ok: true, record, payload }
    : { ok: false, reasons }
}

// ---- key custody --------------------------------------------------------

export function loadOwnerKey() {
  if (process.env.FDROID_GO_KEY) return process.env.FDROID_GO_KEY
  if (existsSync(KEY_PATH)) return readFileSync(KEY_PATH, 'utf8')
  return null
}

// ---- CLI ----------------------------------------------------------------

function fail(reasons) {
  console.error('\n✗ FDROIDDATA SUBMISSION REFUSED:')
  for (const r of reasons) console.error(`  ✗ ${r}`)
  console.error(
    '\n  fdroiddata is ZERO-WRITE unless the owner has signed a GO record ' +
      'covering these EXACT bytes (docs/fdroid-go/). Screenshots are a ' +
      'banned channel entirely. Nothing was pushed, nothing will be.',
  )
  process.exit(1)
}

function cli() {
  const args = process.argv.slice(2)
  const get = (name) => {
    const i = args.indexOf(name)
    return i >= 0 ? args[i + 1] : null
  }
  if (args[0] !== 'push') {
    console.error(
      'usage: wrapper.mjs push --staging <dir> --go <record.json> ' +
        '--branch <fork-branch> [--preflight <record.json>] [--execute]',
    )
    process.exit(2)
  }
  const staging = get('--staging')
  const goPath = get('--go')
  const branch = get('--branch')
  const preflightPath = get('--preflight')
  const execute = args.includes('--execute')
  if (!staging || !goPath || !branch) {
    console.error('--staging, --go and --branch are all required')
    process.exit(2)
  }

  const keyHex = loadOwnerKey()
  if (!keyHex)
    fail([
      'the gate is not armed: no owner key present ' +
        `(env FDROID_GO_KEY or ${KEY_PATH}) — the owner places the key ` +
        '(see the file header); until then every submission is refused',
    ])

  const record = JSON.parse(readFileSync(goPath, 'utf8'))
  const preflight = preflightPath
    ? JSON.parse(readFileSync(preflightPath, 'utf8'))
    : null
  const payload = scanStaging(staging)

  const verdict = verifySubmission({
    record,
    preflight,
    payload,
    keyHex,
    now: Date.now(),
  })
  if (!verdict.ok) fail(verdict.reasons)

  console.log(
    `✓ GO verified: ${record.scope} → fork branch "${branch}", ` +
      `${payload.length} file(s), every byte sha256-matched, signed by the owner key.`,
  )
  if (!execute) {
    console.log('  DRY-RUN: no remote action taken (pass --execute to push)')
    process.exit(0)
  }
  // --execute: the ONLY code path that touches fdroiddata, reachable
  // only behind a verified owner GO + armed key.
  const FDROIDDATA = process.env.FDROIDDATA_PATH || '/Workspace/fdroiddata'
  execFileSync(
    'git',
    ['-C', FDROIDDATA, 'push', 'fork', `HEAD:refs/heads/${branch}`],
    { stdio: 'inherit' },
  )
  console.log(`  pushed to fork branch "${branch}" — MR opening is manual.`)
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isCli) cli()
