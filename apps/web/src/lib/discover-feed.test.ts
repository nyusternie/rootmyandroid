// src/lib/discover-feed.test.ts — the DISCOVER feed builder (the mobile
// Discover tab's social feed): dated items newest first, undated why
// solutions after in gallery order, kernel version dates, absolute URLs.
import { describe, expect, it } from 'vitest'
import { buildDiscoverFeed, kernelVersionDate } from './discover-feed'

describe('kernelVersionDate', () => {
  it('parses the date-based kernel version into an ISO date', () => {
    expect(kernelVersionDate('v26.12.27')).toBe('2026-12-27')
    expect(kernelVersionDate('v27.1.2')).toBe('2027-01-02')
  })

  it('rejects anything that is not a date-based version', () => {
    expect(kernelVersionDate('1.0.0')).toBeNull()
    expect(kernelVersionDate('v26.13.40')).toBeNull()
    expect(kernelVersionDate('')).toBeNull()
  })
})

describe('buildDiscoverFeed', () => {
  const input = {
    why: [
      { slug: 'ai-harness', title: 'AI Harness', blurb: 'On-device AI.', art: 'https://media.rootmyandroid.com/img/why/ai-harness.webp' },
      { slug: 'root-management', title: 'Root Management', blurb: 'Root tools.', art: null },
    ],
    guides: [
      { id: 'what-is-rooting', title: 'Root Your Android', description: 'Root explained.', date: '2026-12-31' },
      { id: 'what-is-logcat', title: 'What Is Logcat?', description: 'Logcat explained.', date: null },
    ],
    kernels: [
      { codename: 'redfin', device: 'Pixel 5', version: 'v26.12.27', blurb: 'Redfin kernel.', banner: 'https://media.rootmyandroid.com/img/kernel/redfin.png', date: '2026-12-27' },
      { codename: 'panther', device: 'Pixel 7', version: 'v26.12.31', blurb: 'Panther kernel.', banner: 'https://media.rootmyandroid.com/img/kernel/panther.png', date: '2026-12-31' },
    ],
    promos: [
      { slug: 'rootz', title: 'Rootz — promo', description: 'The relay daemon.', date: '2026-12-21', poster: 'https://media.rootmyandroid.com/rootz/poster.jpg', url: 'https://rootmyandroid.com/rootz' },
    ],
  }

  it('orders dated items newest first and undated why solutions after in gallery order', () => {
    const items = buildDiscoverFeed(input)
    expect(items.map((i) => i.id)).toEqual([
      'kernel:panther:v26.12.31',
      'guide:what-is-rooting',
      'kernel:redfin:v26.12.27',
      'promo:rootz',
      'guide:what-is-logcat',
      'why:ai-harness',
      'why:root-management',
    ])
  })

  it('builds absolute site URLs and keeps the art/image per kind', () => {
    const items = buildDiscoverFeed(input)
    const guide = items.find((i) => i.id === 'guide:what-is-rooting')!
    expect(guide.url).toBe('https://rootmyandroid.com/guide/what-is-rooting')
    expect(guide.image).toBe('https://media.rootmyandroid.com/img/guides/what-is-rooting.png')
    const kernel = items.find((i) => i.id === 'kernel:panther:v26.12.31')!
    expect(kernel.url).toBe('https://rootmyandroid.com/kernel/panther/')
    expect(kernel.title).toBe('Pixel 7 kernel v26.12.31')
    const why = items.find((i) => i.id === 'why:ai-harness')!
    expect(why.url).toBe('https://rootmyandroid.com/why/ai-harness/')
    expect(why.date).toBeNull()
    const whyNoArt = items.find((i) => i.id === 'why:root-management')!
    expect(whyNoArt.image).toBe('')
  })
})
