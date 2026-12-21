# Contributing to Root My Android

Thank you for wanting to help — contributions like yours are exactly what
keeps this project moving.

This file is the v1 guide. We iterate on it over time; if anything here
is unclear, open an issue and ask. We would rather answer a question
than have you guess.

## What this project is

Root My Android is a free, MIT-licensed Android app that reads your
device's real state — bootloader, verification, root-side facts — and
shows you the evidence behind every line, so a rooting decision rests on
facts, never guesses. The core scan is free and needs no account.
Everything the app claims, it can show you.

## How to contribute

1. Fork the repo, create a branch for your change.
2. Open a pull request. First-time contributors: CI needs a maintainer
   to approve the first run — that is normal, nothing is wrong.
3. We review, we may ask for adjustments, then we squash-merge with your
   authorship preserved.

## What we welcome right now

### Translations

This is the biggest open lane, and we would love your help.

**Store listing** (`fastlane/metadata/android/<locale>/`):
`title.txt`, `short_description.txt` (80-char limit),
`full_description.txt` (4000-char limit; HTML like `<b>` survives
F-Droid rendering, `<code>` does not). Spanish is published under
**es-ES** and treated as generic Spanish for all Spanish-speaking
traffic (es-US/es-MX included).

**App UI strings** (`apps/android/i18n/`): `en.ts` is the source of
truth. A translation is ONE file — `es.ts`, `de.ts`, … — typed
`typeof en`, so the compiler refuses an incomplete or misspelled
translation: if a key is missing, the build fails. No i18next, no
bridges, no build step — just typed strings and a `t()` lookup.

**Changelogs** (`fastlane/metadata/android/<locale>/changelogs/`):
one file per version code.

### Code

Fixes and features are welcome. The rules that matter most:

- **Tests gate everything.** CI runs type-check, the full test suites,
  and a build before anything deploys. Never delete a test to go green.
- **No guessing device behavior.** If a claim cannot be verified from
  the code or a real device, say so and ask — do not invent it. Values
  a device does not report render as "unknown"; that honesty is the
  product.
- **No third-party SDKs for anything privacy-adjacent**, and no
  analytics that identify anyone. What ships today is the bar.

## The copy laws (translations too)

These apply to every user-facing string, in every language:

1. **Money:** explicit decimals, always — `$5.00`, never `$5`. GURU
   amounts in caps with decimals: `5.00 GURU`. Rate line:
   `1.00 GURU = $1.00`.
2. **Plan tiers:** LITE / PRO in ALL CAPS everywhere.
3. **Never translated:** GURU, Rootz, Root My Android, Guardian Angel,
   Sage, The Elder, and tool names (App Manager, CorpseFinder,
   Privacy Lockdown, …).
4. **Dead words (never appear):** "subscription", "Subscribe",
   "discount", "Nitro", "Halo". Plans are upgrades with term limits;
   the call to action is "Upgrade".
5. **Tone:** plain, technical, honest — warm and direct, no emoji.
   Match the voice of the English copy rather than translating it
   word-for-word.

## Review

This round, translations are reviewed against the copy laws and the
structure by the maintainers — no separate native-review gate. We may
ask for small adjustments; that is iteration, not rejection. Future
rounds may add locale reviewers as the contributor community grows.

## Where things live

```
apps/android/          the Android app (React Native)
apps/web/               the website (Astro, static)
apps/rootz/             the Rootz relay app (Kotlin)
apps/rootzd/            the root daemon (Rust)
fastlane/               store listings + changelogs
apps/android/i18n/      the app string dictionaries
docs/                   design briefs and handoff records
```

Thanks again — and if you were about to translate something and the
structure is missing, open an issue first; we will get it in place.
