// apps/android/__tests__/discover.test.ts — the DISCOVER screen's pure
// core: the /discover.json feed parser, the looping pager and the browser
// URL normalizer.
import { describe, expect, it } from 'vitest';
import { hostOf, nextFeedPage, normalizeBrowserUrl, parseDiscoverFeed } from '../discover';

describe('parseDiscoverFeed', () => {
  it('parses the feed manifest and skips non-conforming rows', () => {
    const items = parseDiscoverFeed({
      ok: true,
      items: [
        { id: 'kernel:panther:v26.12.31', kind: 'kernel', title: 'Pixel 7 kernel v26.12.31', text: 't', image: 'https://img', url: 'https://rootmyandroid.com/kernel/panther/', date: '2026-12-31' },
        { id: 'why:ai-harness', kind: 'why', title: 'AI Harness', text: 'b', image: '', url: 'https://rootmyandroid.com/why/ai-harness/', date: null },
        { id: 'bad', kind: 'nope', title: 'x', url: 'https://x' },
        { id: 'missing-url', kind: 'why', title: 'x' },
      ],
    });
    expect(items).toHaveLength(2);
    expect(items[0].kind).toBe('kernel');
    expect(items[1].date).toBeNull();
    expect(items[1].image).toBe('');
  });

  it('returns an empty list for non-conforming payloads', () => {
    expect(parseDiscoverFeed(null)).toEqual([]);
    expect(parseDiscoverFeed({ items: 42 })).toEqual([]);
  });
});

describe('nextFeedPage', () => {
  it('slices a page and loops back to the start at the end', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f'];
    const first = nextFeedPage(items, 0, 4);
    expect(first.page).toEqual(['a', 'b', 'c', 'd']);
    expect(first.cursor).toBe(4);
    const second = nextFeedPage(items, first.cursor, 4);
    expect(second.page).toEqual(['e', 'f', 'a', 'b']);
    expect(second.cursor).toBe(2);
  });

  it('returns an empty page for an empty list', () => {
    expect(nextFeedPage([], 0, 5)).toEqual({ page: [], cursor: 0 });
  });
});

describe('normalizeBrowserUrl', () => {
  it('adds https:// when the scheme is missing', () => {
    expect(normalizeBrowserUrl('rootmyandroid.com')).toBe('https://rootmyandroid.com/');
    expect(normalizeBrowserUrl('  https://rootmyandroid.com/kernels  ')).toBe('https://rootmyandroid.com/kernels');
  });

  it('accepts http and rejects other schemes or empty input', () => {
    expect(normalizeBrowserUrl('http://example.com/x')).toBe('http://example.com/x');
    expect(normalizeBrowserUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeBrowserUrl('not a url')).toBeNull();
    expect(normalizeBrowserUrl('')).toBeNull();
  });
});

describe('hostOf', () => {
  it('shows the bare hostname', () => {
    expect(hostOf('https://www.rootmyandroid.com/kernels')).toBe('rootmyandroid.com');
    expect(hostOf('not a url')).toBe('not a url');
  });
});
