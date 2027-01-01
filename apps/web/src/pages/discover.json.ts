// src/pages/discover.json.ts — the build-time DISCOVER feed manifest
// (dist/discover.json): the mobile app's Discover tab reads it as its
// social feed. Generated from the live site content (the Why Root?
// solutions, the guides collection, the kernels index, the three promo
// films), so adding a guide / kernel / solution updates the feed with no
// app release.
import { getCollection } from 'astro:content'
import type { APIRoute } from 'astro'
import enWhy from '../i18n/en/why'
import { whyArt } from '../data/why-icons'
import { KERNELS } from '../data/kernels'
import { buildDiscoverFeed, kernelVersionDate } from '../lib/discover-feed'

// The three promo films (media.rootmyandroid.com manifest facts — the
// posters live beside the films; the titles/descriptions mirror the
// media manifest verbatim).
const PROMOS = [
  {
    slug: 'rootz',
    title: 'Rootz — promo',
    description:
      'The relay daemon and the toolkit: wireless ADB pairing, the outbound relay, the web terminal, the nine free instruments, and the plans.',
    date: '2026-12-21',
    poster: 'https://media.rootmyandroid.com/rootz/poster.jpg',
    url: 'https://rootmyandroid.com/rootz',
  },
  {
    slug: 'guardian-angel',
    title: 'Guardian Angel — promo',
    description:
      "Parental device management: account sync, device protection, messages and call logs on the plans, the app inventory, and the account's device view.",
    date: '2026-12-19',
    poster: 'https://media.rootmyandroid.com/guardian-angel/poster.jpg',
    url: 'https://rootmyandroid.com/guardian-angel',
  },
  {
    slug: 'app',
    title: 'Root My Android — promo',
    description:
      'The free on-device scan and the Device hub: App Manager, Files, Trackers, Firewall, the invite/referral, the encrypted backups, and the account.',
    date: '2026-12-19',
    poster: 'https://media.rootmyandroid.com/app/poster.jpg',
    url: 'https://rootmyandroid.com/',
  },
]

export const GET: APIRoute = async () => {
  const guides = await getCollection('guides', ({ data }) => !data.draft)
  const items = buildDiscoverFeed({
    why: enWhy.solutions.map((s) => ({
      slug: s.slug,
      title: s.title,
      blurb: s.blurb,
      art: whyArt[s.slug] ?? null,
    })),
    guides: guides.map((g) => ({
      id: g.id,
      title: g.data.title,
      description: g.data.description,
      date: g.data.updated
        ? g.data.updated.toISOString().slice(0, 10)
        : g.data.published
          ? g.data.published.toISOString().slice(0, 10)
          : null,
    })),
    kernels: KERNELS.filter((k) => k.live).map((k) => ({
      codename: k.codename,
      device: k.device,
      version: k.version,
      blurb: k.blurb,
      banner: k.banner,
      date: kernelVersionDate(k.version),
    })),
    promos: PROMOS,
  })
  return new Response(JSON.stringify({ ok: true, count: items.length, items }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}
