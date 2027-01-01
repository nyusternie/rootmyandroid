<!-- docs/HANDOFF-2026-12-31-home-og-verbiage.md -->

# HANDOFF — homepage OG verbiage ("Release Your FULL Power" → "Unlock the FULL Power of Your Android Phone")

**From:** media lane · **To:** web team · **Date:** 2026-12-31

## 1. What the owner ordered

The homepage title string **"Release Your FULL Power"** is wrong. New verbiage:

> **Unlock the FULL Power of Your Android Phone**

The homepage lede/description is also reworded and now cites the **TOP 3** of
the 15 benefits: **AI Harness**, **De-Googled OS**, **Parental Controls**
(the site's own card order #1–#3 in `apps/web/src/i18n/en/why.ts`).

## 2. The image is already done (media lane — live)

`https://media.rootmyandroid.com/img/og/home.png`

| Field | Value |
|---|---|
| Size | 1200×630, 525,821 B |
| md5 | `1e956e495394eb08ee16b08ba207a294` |
| Title (in-image) | Unlock the FULL Power of Your Android Phone |
| Lede (in-image) | P1: "Take back what the manufacturer kept for itself: on-device AI, a de-Googled system, and privacy-first parental controls." · P2 (its own paragraph): "Scan your device free, right in your browser. Private — nothing leaves your computer." |
| CTA (in-image) | Scan Your Device — FREE! |

**No site change is needed for the image** — `Home.astro:38` already points
`ogImage` at that URL. The purge is done; the custom domain serves the new
bytes (verified 2026-12-31).

## 3. The site change (web team)

### 3.1 Required — the page title

`apps/web/src/i18n/en/home.ts` line 8:

```diff
-  metaTitle: 'Release Your FULL Power',
+  metaTitle: 'Unlock the FULL Power of Your Android Phone',
```

This is the string that renders as `<title>` and `og:title`
(`apps/web/src/components/pages/Home.astro:38` → `<Base title={d.home.metaTitle} …>`).

### 3.2 Recommended — the og:image alt

`apps/web/src/components/pages/Home.astro` line 38:

```diff
-ogImageAlt="Root My Android — release your full power: free read-only device scan in your browser"
+ogImageAlt="Root My Android — unlock the full power of your Android phone: free read-only device scan in your browser"
```

### 3.3 Flagged for the owner — the same verb in two descriptions

`apps/web/src/i18n/en/home.ts` lines 9–13 still open with the old verb:

- `metaDescription`: `"Release your Android's full power — …"`
- `schemaAppDescription`: `"Release your Android's full power: …"`

Recommend aligning both to `"Unlock your Android's full power …"`. These are
**not** the string the owner quoted; treat as a line item to confirm, not a
silent edit.

### 3.4 The other six locales

`metaTitle` in the other six dictionaries still carries the old "Release /
Unleash" phrasing (current values):

| Locale | Current `metaTitle` |
|---|---|
| ar | `أطلق قوّتك الكاملة` |
| de | `Entfessle deine VOLLE Kraft` |
| es | `Libera tu PODER total` |
| ko | `당신의 모든 잠재력을 발휘하세요` |
| ru | `Раскрой свою ПОЛНУЮ мощь` |
| zh | `释放你的全部潜能` |

They need the equivalent of **"Unlock the FULL Power of Your Android Phone"**.
The web team owns the translations.

## 4. Verification after deploy

1. `curl -s https://rootmyandroid.com/ | grep -o '<title>[^<]*</title>'` →
   the new string.
2. `curl -s https://rootmyandroid.com/ | grep -o 'og:title" content="[^"]*"'` →
   the new string.
3. `og:image` still `https://media.rootmyandroid.com/img/og/home.png`.
4. Live image bytes: `curl -s -A 'Mozilla/5.0 Chrome/126'
   https://media.rootmyandroid.com/img/og/home.png | md5sum` →
   `1e956e495394eb08ee16b08ba207a294`.

## 5. CI note

The only file that must change is `apps/web/src/i18n/en/home.ts` (code) —
a normal Web CI run is expected and correct. The media-side docs commit is
docs-only and stays silent under `web.yml` `paths-ignore` (`*.md`, `docs/**`).
