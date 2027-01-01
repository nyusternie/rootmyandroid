// src/lib/discover-feed.ts — the /discover.json feed builder (the mobile
// DISCOVER tab's social feed): the published surfaces — the 15 Why Root?
// solutions, the guides, the shipped kernels and the three promo films —
// assembled into one post list. Static hosting serves the prerendered JSON
// (src/pages/discover.json.ts); the app pages through it.
//
// The feed carries only facts already published on the site: no new copy,
// no counts, no ratings. Undated items (the Why Root? solutions) sort after
// the dated ones, in their gallery order.

export type DiscoverFeedKind = 'why' | 'guide' | 'kernel' | 'promo'

export interface DiscoverFeedItem {
  id: string
  kind: DiscoverFeedKind
  title: string
  text: string
  image: string
  url: string
  date: string | null
}

export interface DiscoverFeedInput {
  why: { slug: string; title: string; blurb: string; art: string | null }[]
  guides: { id: string; title: string; description: string; date: string | null }[]
  kernels: {
    codename: string
    device: string
    version: string
    blurb: string
    banner: string
    date: string | null
  }[]
  promos: {
    slug: string
    title: string
    description: string
    date: string
    poster: string
    url: string
  }[]
}

const SITE = 'https://rootmyandroid.com'

/** `v26.12.27` → `2026-12-27` (the kernel version IS its release date —
 *  date-based versioning, AGENTS.md rule 10). Anything else → null. */
export function kernelVersionDate(version: string): string | null {
  const m = /^v?(\d{2})\.(\d{1,2})\.(\d{1,2})$/.exec(String(version ?? '').trim())
  if (!m) return null
  const [yy, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null
  const pad = (n: number) => String(n).padStart(2, '0')
  return `20${yy}-${pad(mo)}-${pad(d)}`
}

export function buildDiscoverFeed(input: DiscoverFeedInput): DiscoverFeedItem[] {
  const dated: DiscoverFeedItem[] = []
  const undated: DiscoverFeedItem[] = []
  const add = (item: DiscoverFeedItem) => (item.date ? dated : undated).push(item)

  for (const k of input.kernels) {
    add({
      id: `kernel:${k.codename}:${k.version}`,
      kind: 'kernel',
      title: `${k.device} kernel ${k.version}`,
      text: k.blurb,
      image: k.banner,
      url: `${SITE}/kernel/${k.codename}/`,
      date: k.date,
    })
  }
  for (const g of input.guides) {
    add({
      id: `guide:${g.id}`,
      kind: 'guide',
      title: g.title,
      text: g.description,
      image: `https://media.rootmyandroid.com/img/guides/${g.id}.png`,
      url: `${SITE}/guide/${g.id}`,
      date: g.date,
    })
  }
  for (const p of input.promos) {
    add({
      id: `promo:${p.slug}`,
      kind: 'promo',
      title: p.title,
      text: p.description,
      image: p.poster,
      url: p.url,
      date: p.date,
    })
  }
  for (const w of input.why) {
    add({
      id: `why:${w.slug}`,
      kind: 'why',
      title: w.title,
      text: w.blurb,
      image: w.art ?? '',
      url: `${SITE}/why/${w.slug}/`,
      date: null,
    })
  }

  // Dated items newest first (the date is an ISO yyyy-mm-dd string — a
  // plain lexicographic compare); undated items keep their gallery order.
  dated.sort((a, b) => String(b.date).localeCompare(String(a.date)))
  return [...dated, ...undated]
}
