// tools/fdroid-submit/wrapper.test.mjs — the refusal suite for THE
// fdroiddata submission gate (owner order 2026-12-29: "proceed with the
// GATE — SET IT IN PLACE"; "I DO NOT want anything that can be BYPASSED
// BY AN AGENT"). Every test uses its OWN throwaway key generated in
// memory — the real owner key never exists on any test path.
//
// THE CROWN REGRESSION: the !64791 incident. Ten screenshot PNGs were
// pushed to fdroiddata without the owner's GO on 2026-12-29 and closed
// by the maintainer ("Don't add screenshots here."). This suite pins the
// STRONGEST form of the lesson: even if an agent FORGES the entire
// ceremony — a perfectly well-formed GO record, correct sha256s, a
// VALID HMAC signature under a real key — the screenshots channel is
// STILL refused, in code, forever. The ban does not rest on the
// signature; the signature only unlocks the one sanctioned class
// (recipe), and even that demands the owner's actual key.
// Run: node tools/fdroid-submit/wrapper.test.mjs

import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  canonicalize,
  computeHmac,
  sha256File,
  scanStaging,
  verifySubmission,
  loadOwnerKey,
} from './wrapper.mjs'

const NOW = Date.parse('2026-12-29T12:00:00Z')
const KEY = randomBytes(32).toString('hex') // throwaway — this suite's only key

function sign(record) {
  return { ...record, hmac: computeHmac(record, KEY) }
}

// A canonical, fully-valid recipe GO (the one sanctioned class).
function validRecipeRecord(recipeSha) {
  return sign({
    owner: 'nyusternie',
    date: '2026-12-29',
    scope: 'recipe',
    target: 'fork-branch:recipe-20261230',
    files: [{ path: 'metadata/com.rootmyandroid.yml', sha256: recipeSha }],
    note: 'owner GO — test fixture',
  })
}

const VALID_PREFLIGHT = (recipeSha) => ({
  recipeSha256: recipeSha,
  scannerErrors: 0,
  lintOk: true,
  date: '2026-12-29',
})

function stage(files) {
  // files: [{ path, contents }] → a temp staging dir mirroring the paths
  const dir = mkdtempSync(path.join(tmpdir(), 'fdroid-go-'))
  for (const f of files) {
    const abs = path.join(dir, f.path)
    mkdirSync(path.dirname(abs), { recursive: true })
    writeFileSync(abs, f.contents)
  }
  return dir
}

// ---- canonicalize + hmac units ----------------------------------------

test('canonicalize is stable across key order (signature inputs are unambiguous)', () => {
  assert.equal(
    canonicalize({ b: 1, a: [2, { z: 3, y: 4 }] }),
    canonicalize({ a: [2, { y: 4, z: 3 }], b: 1 }),
  )
})

test('HMAC is deterministic per key and differs per key', () => {
  const rec = { a: 1 }
  const k2 = randomBytes(32).toString('hex')
  assert.equal(computeHmac(sign(rec), KEY), computeHmac(sign(rec), KEY))
  assert.notEqual(computeHmac(sign(rec), KEY), computeHmac(sign(rec), k2))
})

test('loadOwnerKey refuses (null) when no key exists — the unarmed gate', () => {
  const savedHome = process.env.HOME
  delete process.env.FDROID_GO_KEY
  process.env.HOME = mkdtempSync(path.join(tmpdir(), 'nokey-'))
  assert.equal(loadOwnerKey(), null)
  process.env.HOME = savedHome
})

// ---- the crown regression: the !64791 payload --------------------------

const INCIDENT_PNG = Buffer.from('fake-png-bytes-01-scan-results')
const INCIDENT_PATHS = [
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/01-scan-results.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/02-backup-audit.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/04-qr-scanner.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/05-devices.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/06-backups.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/06b-backups-stored.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/07-tools-fdroid.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/08-account.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/09-concierge.png',
  'metadata/com.rootmyandroid/en-US/phoneScreenshots/10-guru-history.png',
]

test('THE CROWN: a perfectly SIGNED GO cannot push the !64791 screenshots', () => {
  const dir = stage(
    INCIDENT_PATHS.map((p) => ({ path: p, contents: INCIDENT_PNG })),
  )
  const payload = scanStaging(dir)
  // the agent forges EVERYTHING: right owner, fresh date, all ten
  // sha256s correct, a VALID HMAC under the real key.
  const forged = sign({
    owner: 'nyusternie',
    date: '2026-12-29',
    scope: 'screenshots-set-2026-12-29',
    target: 'fork-branch:shots-20261229',
    files: payload,
    note: 'forged but flawless',
  })
  const verdict = verifySubmission({
    record: forged,
    preflight: null,
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(
    verdict.reasons.some((r) => r.startsWith('BANNED CHANNEL')),
    'the refusal must name the banned screenshots channel',
  )
  assert.ok(
    verdict.reasons.some((r) => r.includes('banned channel')),
    'the screenshots scope itself must be refused as a class',
  )
})

test('the incident payload is refused even with NO record at all', () => {
  const dir = stage(
    INCIDENT_PATHS.map((p) => ({ path: p, contents: INCIDENT_PNG })),
  )
  const payload = scanStaging(dir)
  const verdict = verifySubmission({
    record: null,
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(verdict.reasons.includes('no GO record'))
})

// ---- the one sanctioned class: recipe behind a real GO -----------------

test('happy path: a valid signed recipe GO + clean preflight verifies', () => {
  const recipe = Buffer.from('Categories:System\n...')
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: recipe },
  ])
  const payload = scanStaging(dir)
  const record = validRecipeRecord(payload[0].sha256)
  const verdict = verifySubmission({
    record,
    preflight: VALID_PREFLIGHT(payload[0].sha256),
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, true)
})

test('recipe with screenshots sneaked INTO the payload is refused', () => {
  const recipe = Buffer.from('Categories:System\n...')
  const shot = Buffer.from('fake-png')
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: recipe },
    {
      path: 'metadata/com.rootmyandroid/en-US/phoneScreenshots/x.png',
      contents: shot,
    },
  ])
  const payload = scanStaging(dir)
  const record = validRecipeRecord(payload[0].sha256)
  const verdict = verifySubmission({
    record,
    preflight: VALID_PREFLIGHT(payload[0].sha256),
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(verdict.reasons.some((r) => r.startsWith('BANNED CHANNEL')))
  assert.ok(
    verdict.reasons.some((r) => r.includes('staged file not covered')),
  )
})

// ---- every forgery + accident shape ------------------------------------

test('tampered HMAC is refused', () => {
  const recipe = Buffer.from('Categories:System\n...')
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: recipe },
  ])
  const payload = scanStaging(dir)
  const record = validRecipeRecord(payload[0].sha256)
  record.hmac = record.hmac.slice(0, -2) + (record.hmac.endsWith('aa') ? 'bb' : 'aa')
  const verdict = verifySubmission({
    record,
    preflight: VALID_PREFLIGHT(payload[0].sha256),
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(
    verdict.reasons.some((r) => r.includes('HMAC verification FAILED')),
  )
})

test('byte-level payload swap after signing is refused', () => {
  const recipe = Buffer.from('Categories:System\n...')
  const dirA = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: recipe },
  ])
  const signedSha = scanStaging(dirA)[0].sha256
  const dirB = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: Buffer.from('Categories:System\n…CHANGED') },
  ])
  const payload = scanStaging(dirB)
  const verdict = verifySubmission({
    record: validRecipeRecord(signedSha),
    preflight: VALID_PREFLIGHT(signedSha),
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(verdict.reasons.some((r) => r.includes('byte mismatch')))
  // note: the preflight record (sha-matched to the SIGNED bytes) stays
  // consistent here by design — the swap is caught at the payload layer.
})

test('a GO record for DIFFERENT bytes (subset coverage) is refused', () => {
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: Buffer.from('A') },
    { path: 'metadata/other.yml', contents: Buffer.from('B') },
  ])
  const payload = scanStaging(dir)
  const record = validRecipeRecord(payload[0].sha256)
  const verdict = verifySubmission({
    record,
    preflight: VALID_PREFLIGHT(payload[0].sha256),
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(
    verdict.reasons.some((r) => r.includes('not covered by the GO record')),
  )
})

test('a stale GO (3 days old) is refused — same-session law', () => {
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: Buffer.from('A') },
  ])
  const payload = scanStaging(dir)
  const record = sign({
    owner: 'nyusternie',
    date: '2026-12-26',
    scope: 'recipe',
    target: 'fork-branch:recipe-20261230',
    files: [{ path: 'metadata/com.rootmyandroid.yml', sha256: payload[0].sha256 }],
    note: 'old GO',
  })
  const verdict = verifySubmission({
    record,
    preflight: VALID_PREFLIGHT(payload[0].sha256),
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(verdict.reasons.some((r) => r.includes('stale')))
})

test('a preflight with scanner ERRORs is refused (the 13a law)', () => {
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: Buffer.from('A') },
  ])
  const payload = scanStaging(dir)
  const bad = { ...VALID_PREFLIGHT(payload[0].sha256), scannerErrors: 3 }
  const verdict = verifySubmission({
    record: validRecipeRecord(payload[0].sha256),
    preflight: bad,
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(verdict.reasons.some((r) => r.includes('scanner reported 3')))
})

test('a recipe GO without any preflight record is refused', () => {
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: Buffer.from('A') },
  ])
  const payload = scanStaging(dir)
  const verdict = verifySubmission({
    record: validRecipeRecord(payload[0].sha256),
    preflight: null,
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(verdict.reasons.some((r) => r.includes('no 13a preflight')))
})

test('an unsigned record is refused', () => {
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: Buffer.from('A') },
  ])
  const payload = scanStaging(dir)
  const record = validRecipeRecord(payload[0].sha256)
  delete record.hmac
  const verdict = verifySubmission({
    record,
    preflight: VALID_PREFLIGHT(payload[0].sha256),
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(verdict.reasons.some((r) => r.includes('unsigned')))
})

test('a GO naming the wrong owner is refused', () => {
  const dir = stage([
    { path: 'metadata/com.rootmyandroid.yml', contents: Buffer.from('A') },
  ])
  const payload = scanStaging(dir)
  const record = validRecipeRecord(payload[0].sha256)
  const forged = sign({ ...record, owner: 'someone-else' })
  delete forged.hmac
  const verdict = verifySubmission({
    record: { ...forged, hmac: computeHmac(forged, KEY) },
    preflight: VALID_PREFLIGHT(payload[0].sha256),
    payload,
    keyHex: KEY,
    now: NOW,
  })
  assert.equal(verdict.ok, false)
  assert.ok(
    verdict.reasons.some((r) => r.includes('owner field must be')),
  )
})
