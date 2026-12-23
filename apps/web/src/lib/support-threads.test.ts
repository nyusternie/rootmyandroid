// src/lib/support-threads.test.ts — the local conversation registry
// (owner ruling 2026-12-22: multiple conversations per Guru-access
// visitor). Pure-logic jest coverage: every helper branch, a fake
// storage for round-trips, and the single-session migration.
import { describe, expect, it } from 'vitest'
import {
  THREADS_KEY,
  THREAD_TITLE_MAX,
  deriveThreadTitle,
  loadThreads,
  migrateSessionThread,
  removeThread,
  saveThreads,
  upsertThread,
} from './support-threads'

class FakeStorage {
  private map = new Map<string, string>()
  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
}

const t = (id: string, title = `thread ${id}`, lastTs = 1000) => ({
  id,
  token: `${id}-token`,
  title,
  lastTs,
})

describe('deriveThreadTitle', () => {
  it('collapses whitespace to one line', () => {
    expect(deriveThreadTitle('how   do i\nroot\n\nmy phone?')).toBe('how do i root my phone?')
  })

  it('trims to the max with an ellipsis, keeping the head', () => {
    const long = 'x'.repeat(THREAD_TITLE_MAX + 10)
    const out = deriveThreadTitle(long)
    expect(out).toHaveLength(THREAD_TITLE_MAX)
    expect(out.endsWith('…')).toBe(true)
    expect(out.startsWith('x')).toBe(true)
  })

  it('leaves an exact-length title untouched', () => {
    const exact = 'y'.repeat(THREAD_TITLE_MAX)
    expect(deriveThreadTitle(exact)).toBe(exact)
  })

  it('names the empty body honestly', () => {
    expect(deriveThreadTitle('   \n  ')).toBe('New conversation')
  })
})

describe('loadThreads / saveThreads', () => {
  it('returns [] for absent, corrupted, or non-array storage', () => {
    const s = new FakeStorage()
    expect(loadThreads(s)).toEqual([])
    s.setItem(THREADS_KEY, '{not json')
    expect(loadThreads(s)).toEqual([])
    s.setItem(THREADS_KEY, '"a string"')
    expect(loadThreads(s)).toEqual([])
  })

  it('drops malformed records, keeps valid ones', () => {
    const s = new FakeStorage()
    s.setItem(
      THREADS_KEY,
      JSON.stringify([
        t('good'),
        { id: 'no-token', title: 'bad', lastTs: 1 },
        { id: 'no-ts', token: 'x', title: 'bad' },
        null,
        42,
      ]),
    )
    expect(loadThreads(s)).toEqual([t('good')])
  })

  it('round-trips through the fake storage', () => {
    const s = new FakeStorage()
    saveThreads(s, [t('a'), t('b', 'second', 999)])
    expect(loadThreads(s)).toEqual([t('a'), t('b', 'second', 999)])
  })
})

describe('upsertThread', () => {
  it('adds a new thread at the head', () => {
    const out = upsertThread([t('old')], t('new', 'fresh', 2000))
    expect(out.map((x) => x.id)).toEqual(['new', 'old'])
  })

  it('refreshes an existing id in place at the head, no duplicate', () => {
    const out = upsertThread([t('a'), t('b')], t('a', 'renamed', 3000))
    expect(out.map((x) => x.id)).toEqual(['a', 'b'])
    expect(out[0].title).toBe('renamed')
    expect(out[0].lastTs).toBe(3000)
  })
})

describe('removeThread', () => {
  it('removes only the named id', () => {
    const out = removeThread([t('a'), t('b')], 'a')
    expect(out.map((x) => x.id)).toEqual(['b'])
  })
})

describe('migrateSessionThread', () => {
  it('seeds the pre-existing single session as a Previous-conversation row', () => {
    const out = migrateSessionThread([], { id: 'legacy', token: 'legacy-token' }, 1234)
    expect(out).toEqual([
      { id: 'legacy', token: 'legacy-token', title: 'Previous conversation', lastTs: 1234 },
    ])
  })

  it('never duplicates an already-registered id', () => {
    const existing = [t('legacy', 'My question', 500)]
    const out = migrateSessionThread(existing, { id: 'legacy', token: 'legacy-token' }, 1234)
    expect(out).toEqual(existing)
  })

  it('prepends without disturbing the rest', () => {
    const out = migrateSessionThread([t('other')], { id: 'legacy', token: 't' }, 1234)
    expect(out.map((x) => x.id)).toEqual(['legacy', 'other'])
  })
})
