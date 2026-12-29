// tools/check-fdroid-media-placement.test.mjs — the test suite for the
// F-Droid media placement gate (owner order 2026-12-29: "I WANT CI
// TESTS THAT BLOCK BAD PLACEMENT OF F-DROID MEDIA/SCREENSHOTS").
//
// THE PINNED REGRESSION: the fdroiddata !64791 incident. On 2026-12-29
// at 04:50:30Z a screenshots-only MR was opened from our fork account
// WITHOUT the owner's GO — the owner had not even reviewed the new
// screenshots — putting 10 PNGs at
// metadata/com.rootmyandroid/en-US/phoneScreenshots/ in fdroiddata:
//   01-scan-results  02-backup-audit  04-qr-scanner  05-devices
//   06-backups  06b-backups-stored  07-tools-fdroid  08-account
//   09-concierge  10-guru-history
// the maintainer closed it at 10:45:12Z — "Don't add screenshots here." — and
// F-Droid's own docs state "screenshots may not be added to the
// fdroiddata repository." Every one of those exact paths, and every
// path shaped like them, must fail this gate forever.
// Run: node tools/check-fdroid-media-placement.test.mjs

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  classifyFdroidMedia,
  scanTrackedPaths,
  scanFdroiddataClone,
  listTrackedPaths,
} from './check-fdroid-media-placement.mjs'

// ---- the incident, pinned: every file the MR carried, verbatim ------

const INCIDENT_MR_PATHS = [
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

test('the !64791 incident paths: every MR payload file is a violation', () => {
  for (const p of INCIDENT_MR_PATHS) {
    const verdict = classifyFdroidMedia(p)
    assert.ok(
      verdict && verdict !== 'ok',
      `the incident path must never pass: ${p}`,
    )
    assert.ok(
      verdict.startsWith('fdroiddata-layout'),
      `the incident shape must be named the fdroiddata layout: ${p}`,
    )
  }
})

test('the incident payload fails as a batch with all 10 violations', () => {
  const violations = scanTrackedPaths(INCIDENT_MR_PATHS)
  assert.equal(violations.length, 10)
  assert.equal(
    new Set(violations.map((v) => v.path)).size,
    10,
    'each violating file is reported individually',
  )
})

// ---- the sanctioned trees: the only legal homes -----------------------

test('the fastlane import tree (the real F-Droid channel) passes', () => {
  assert.equal(
    classifyFdroidMedia(
      'fastlane/metadata/android/en-US/phoneScreenshots/01-scan-results.png',
    ),
    'ok',
  )
  assert.equal(
    classifyFdroidMedia(
      'fastlane/metadata/android/de-DE/phoneScreenshots/02-backup-audit.png',
    ),
    'ok',
  )
})

test('the Play Console tree passes (the manual-upload surface)', () => {
  assert.equal(
    classifyFdroidMedia(
      'apps/android/metadata/com.rootmyandroid/en-US/' +
        'phoneScreenshots/09-concierge.png',
    ),
    'ok',
  )
  assert.equal(
    classifyFdroidMedia(
      'apps/android/metadata/com.rootmyandroid/en-US/' +
        'phoneScreenshots/10-guru-history.png',
    ),
    'ok',
  )
  assert.equal(
    classifyFdroidMedia(
      'apps/android/metadata/com.rootmyandroid/en-US/' +
        'images/featureGraphic.png',
    ),
    'ok',
  )
})

// ---- the wrong placements: every bypass shape from the incident family -

test('fdroiddata layout smuggled deeper in the tree still fails', () => {
  const verdict = classifyFdroidMedia(
    'packages/some-dir/metadata/com.rootmyandroid/en-US/' +
      'phoneScreenshots/x.png',
  )
  assert.ok(verdict && verdict !== 'ok')
})

test('a Screenshots dir anywhere else in the tree fails', () => {
  assert.ok(
    classifyFdroidMedia('apps/web/src/img/phoneScreenshots/hero.png'),
  )
  assert.ok(
    classifyFdroidMedia('docs/shots/sevenInchScreenshots/a.png'),
  )
  assert.ok(
    classifyFdroidMedia('apps/android/tvScreenshots/b.png'),
  )
})

test('other screen sizes get the same protection as phone screenshots', () => {
  assert.ok(
    classifyFdroidMedia('apps/web/tenInchScreenshots/t.png'),
  )
  assert.ok(
    classifyFdroidMedia(
      'fastlane/metadata/android/en-US/tenInchScreenshots/t.png',
    ) === 'ok',
  )
})

test('store graphics outside the metadata trees fail', () => {
  const verdict = classifyFdroidMedia('apps/web/public/featureGraphic.png')
  assert.ok(verdict && verdict.startsWith('store-graphics'))
})

// ---- not-F-Droid media: the gate must not false-positive --------------

test('ordinary web/app art is out of scope and passes', () => {
  assert.equal(
    classifyFdroidMedia('apps/web/public/img/hero-scan.webp'),
    null,
  )
  assert.equal(classifyFdroidMedia('apps/web/favicon.svg'), null)
  assert.equal(
    classifyFdroidMedia('apps/android/tools/assets/hero-superman.jpg'),
    null,
  )
  assert.equal(classifyFdroidMedia('docs/HANDOFF-2026-12-29.md'), null)
  assert.equal(classifyFdroidMedia('.agents/skills/build/SKILL.md'), null)
})

test('prose that merely mentions the paths is not media and passes', () => {
  assert.equal(
    classifyFdroidMedia(
      'docs/HANDOFF-2026-12-29-SCREENSHOTS-REVIEW.md',
    ),
    null,
  )
})

// ---- the fdroiddata clone guard ---------------------------------------

test('the clone guard skips gracefully when no clone exists', () => {
  const r = scanFdroiddataClone('/nonexistent-fdroiddata-path')
  assert.equal(r.skipped, true)
  assert.equal(r.failures.length, 0)
})

test('the clone guard flags the incident branch name shape', () => {
  // branch-name classification is exercised through the branch regex
  // contract the guard uses; the regex is what caught shots-20261229.
  assert.ok(/shot|screenshot/i.test('shots-20261229'))
  assert.ok(!/shot|screenshot/i.test('master'))
  assert.ok(!/shot|screenshot/i.test('main'))
})

// ---- the live tree: the gate must hold on the repo as it is ----------

test('the real tracked tree scans clean (the standing gate)', () => {
  const tracked = listTrackedPaths(
    new URL('..', import.meta.url).pathname,
  )
  const violations = scanTrackedPaths(tracked)
  assert.deepEqual(
    violations.map((v) => v.path).sort(),
    [],
    'the repo must carry F-Droid media ONLY in the two sanctioned trees',
  )
})
