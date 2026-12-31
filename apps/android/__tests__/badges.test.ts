/**
 * apps/android/__tests__/badges.test.ts — the badge & stars pure gate
 * (owner orders 2026-12-31, web+app handoff
 * docs/HANDOFF-2026-12-31-webapp-badges-rewards-surfaces.md): the
 * GET /v1/badges/{n} wire parser, the catalog+progress merge, the next
 * objective, the once-per-device celebration list, the remote badge art
 * URL pattern, and the i18n keys the Rewards screen speaks.
 *
 * @format
 */

import {
  BADGE_MEDIA_BASE,
  badgeArtUrl,
  mergeBadges,
  mergeCelebrated,
  newlyUnlocked,
  nextObjective,
  orderBadges,
  parseBadges,
  parseCelebrated,
} from '../badges';
import { setI18nLocaleForTests, t } from '../i18n';
import { en } from '../i18n/en';

const WIRE = {
  ok: true,
  catalog: [
    { id: 'scanner', name: 'The Scanner', max_stars: 5, rungs: ['1st scan', '10 scans', '2nd device', '25 scans', '50 scans'] },
    { id: 'follow', name: 'The Follow', max_stars: 1, rungs: ['Post your referral link to X'] },
  ],
  progress: [{ badge_id: 'scanner', stars: 2, unlocked: 0, unlock_ts: null }],
};

describe('parseBadges', () => {
  it('parses the catalog + progress wire (the catalog owns names/ladders/max_stars)', () => {
    const parsed = parseBadges(WIRE);
    expect(parsed).not.toBeNull();
    expect(parsed!.catalog[0]).toEqual({
      id: 'scanner',
      name: 'The Scanner',
      maxStars: 5,
      ladder: ['1st scan', '10 scans', '2nd device', '25 scans', '50 scans'],
    });
    expect(parsed!.progress).toEqual([
      { badgeId: 'scanner', stars: 2, unlocked: false, unlockTs: null },
    ]);
  });

  it('accepts object ladder rows and the ladder/objectives aliases', () => {
    const parsed = parseBadges({
      ok: true,
      catalog: [
        {
          badge_id: 'rooted',
          name: 'The Rooted',
          max_stars: 2,
          objectives: [{ label: 'pre-root backup' }, { text: 'bootloader unlocked' }, 'patch applied'],
        },
      ],
    });
    expect(parsed!.catalog[0]).toEqual({
      id: 'rooted',
      name: 'The Rooted',
      maxStars: 2,
      ladder: ['pre-root backup', 'bootloader unlocked', 'patch applied'],
    });
  });

  it('returns null on non-conforming shapes — never invents progress', () => {
    expect(parseBadges(null)).toBeNull();
    expect(parseBadges({})).toBeNull();
    expect(parseBadges({ ok: false, catalog: WIRE.catalog })).toBeNull();
    expect(parseBadges({ ok: true })).toBeNull();
    expect(parseBadges({ ok: true, catalog: [] })).toBeNull();
    expect(parseBadges({ ok: true, catalog: [{ id: 'x' }] })).toBeNull();
    expect(parseBadges({ ok: true, catalog: [{ id: 'x', name: 'X', max_stars: 0 }] })).toBeNull();
  });

  it('skips malformed progress rows and treats a missing progress array as empty', () => {
    const parsed = parseBadges({
      ok: true,
      catalog: WIRE.catalog,
      progress: [null, { badge_id: '' }, { badge_id: 'scanner', stars: '3', unlocked: 1, unlock_ts: '1700000000' }],
    });
    expect(parsed!.progress).toEqual([
      { badgeId: 'scanner', stars: 3, unlocked: true, unlockTs: 1700000000 },
    ]);
    expect(parseBadges({ ok: true, catalog: WIRE.catalog })!.progress).toEqual([]);
  });
});

describe('mergeBadges + nextObjective', () => {
  it('joins catalog + progress in catalog order, missing progress = 0 stars', () => {
    const views = mergeBadges(parseBadges(WIRE)!);
    expect(views.map((b) => b.id)).toEqual(['scanner', 'follow']);
    expect(views[0].stars).toBe(2);
    expect(views[0].unlocked).toBe(false);
    expect(views[1].stars).toBe(0);
    expect(views[1].unlocked).toBe(false);
  });

  it('clamps stars to max and unlocks at MAX even without the server flag', () => {
    const views = mergeBadges(
      parseBadges({
        ok: true,
        catalog: WIRE.catalog,
        progress: [
          { badge_id: 'scanner', stars: 9, unlocked: 0 },
          { badge_id: 'follow', stars: 1, unlocked: 1, unlock_ts: 42 },
        ],
      })!,
    );
    expect(views[0].stars).toBe(5);
    expect(views[0].unlocked).toBe(true);
    expect(views[1].unlocked).toBe(true);
    expect(views[1].unlockTs).toBe(42);
  });

  it('nextObjective is the ladder step after the earned stars — null at MAX', () => {
    const views = mergeBadges(parseBadges(WIRE)!);
    expect(nextObjective(views[0])).toBe('2nd device');
    expect(nextObjective({ ...views[0], stars: 5, unlocked: true })).toBeNull();
    expect(nextObjective({ ...views[0], ladder: [], stars: 0 })).toBeNull();
  });
});

describe('orderBadges (The Rooted 2nd + The Follow 2nd row — owner orders 2026-12-31)', () => {
  const ids = [
    'scanner', 'first_steps', 'rooted', 'scholar', 'guru_student', 'hands_free',
    'backup_believer', 'bridge', 'evangelist', 'collector', 'path_finder',
    'patron', 'under_hood', 'follow',
  ];
  const views = mergeBadges({
    catalog: ids.map((id) => ({ id, name: id, maxStars: 1, ladder: ['x'] })),
    progress: [],
  });

  it('pins The Rooted to the 2nd spot and The Follow to index 2 (the 2nd row)', () => {
    expect(views.findIndex((b) => b.id === 'rooted')).toBe(1);
    expect(views.findIndex((b) => b.id === 'follow')).toBe(2);
    expect(views.map((b) => b.id)).toEqual([
      'scanner', 'rooted', 'follow', 'first_steps', 'scholar', 'guru_student',
      'hands_free', 'backup_believer', 'bridge', 'evangelist', 'collector',
      'path_finder', 'patron', 'under_hood',
    ]);
  });

  it('still pins The Rooted to the 2nd spot when The Follow is absent', () => {
    const noFollow = views.filter((b) => b.id !== 'follow');
    expect(orderBadges(noFollow).map((b) => b.id)).toEqual([
      'scanner', 'rooted', 'first_steps', 'scholar', 'guru_student', 'hands_free',
      'backup_believer', 'bridge', 'evangelist', 'collector', 'path_finder',
      'patron', 'under_hood',
    ]);
  });

  it('is a no-op when both are already in place or absent', () => {
    const already = views.slice();
    expect(orderBadges(already).map((b) => b.id)).toEqual(already.map((b) => b.id));
    const none = views.filter((b) => b.id !== 'rooted' && b.id !== 'follow');
    expect(orderBadges(none).map((b) => b.id)).toEqual(none.map((b) => b.id));
  });
});

describe('newlyUnlocked + the celebration list', () => {
  const unlockedViews = mergeBadges(
    parseBadges({
      ok: true,
      catalog: WIRE.catalog,
      progress: [
        { badge_id: 'scanner', stars: 5, unlocked: 1 },
        { badge_id: 'follow', stars: 1, unlocked: 1 },
      ],
    })!,
  );

  it('returns only unlocked badges not yet celebrated on this device', () => {
    expect(newlyUnlocked(unlockedViews, []).map((b) => b.id)).toEqual(['scanner', 'follow']);
    expect(newlyUnlocked(unlockedViews, ['scanner']).map((b) => b.id)).toEqual(['follow']);
    expect(newlyUnlocked(unlockedViews, ['scanner', 'follow'])).toEqual([]);
  });

  it('parses the persisted celebration list strictly (junk → empty)', () => {
    expect(parseCelebrated('["scanner","follow"]')).toEqual(['scanner', 'follow']);
    expect(parseCelebrated('[1,null,"x"]')).toEqual(['x']);
    expect(parseCelebrated('')).toEqual([]);
    expect(parseCelebrated(null)).toEqual([]);
    expect(parseCelebrated('not json')).toEqual([]);
    expect(parseCelebrated('{"a":1}')).toEqual([]);
  });

  it('merges celebrated ids without duplicates', () => {
    expect(mergeCelebrated(['scanner'], ['scanner', 'follow'])).toEqual(['scanner', 'follow']);
    expect(mergeCelebrated([], ['follow'])).toEqual(['follow']);
  });
});

describe('badgeArtUrl (the remote HYBRID art URL pattern)', () => {
  it('maps all 14 catalog ids to the media-host badge PNG URL', () => {
    const ids = [
      'scanner', 'first_steps', 'rooted', 'scholar', 'guru_student', 'hands_free',
      'backup_believer', 'bridge', 'evangelist', 'collector', 'path_finder',
      'patron', 'under_hood', 'follow',
    ];
    for (const id of ids) {
      expect(badgeArtUrl(id)).toBe(`${BADGE_MEDIA_BASE}/${id}.png`);
    }
    expect(BADGE_MEDIA_BASE).toBe('https://media.rootmyandroid.com/img/badges');
  });
});

describe('the Rewards screen i18n keys', () => {
  afterEach(() => {
    setI18nLocaleForTests();
  });

  it('carries the badge keys (spot-pins)', () => {
    expect(t('badges_title')).toBe('Rewards');
    expect(t('badges_unlocked')).toBe('Unlocked');
    expect(t('badges_stars_label', { n: 2, max: 5 })).toBe('2 of 5 stars');
    expect(t('badges_follow_locked')).toContain('Post your referral link to X');
    expect(t('badges_follow_coming_soon')).toContain('Coming soon');
  });

  it('the English dictionary carries every key the Rewards screen speaks', () => {
    const keys = [
      'badges_title', 'badges_panel_title', 'badges_row_label', 'badges_row_desc',
      'badges_intro', 'badges_load_failed', 'badges_retry', 'badges_unlocked',
      'badges_stars_label', 'badges_follow_locked', 'badges_follow_need_code',
      'badges_follow_share', 'badges_follow_handle_label', 'badges_follow_placeholder',
      'badges_follow_verify', 'badges_follow_verified', 'badges_follow_err_no_post',
      'badges_follow_err_not_following', 'badges_follow_err_invalid',
      'badges_follow_err_generic', 'badges_follow_coming_soon',
      'rewards_history_title', 'rewards_history_note', 'rewards_history_pending',
      'rewards_history_empty', 'rewards_history_bound', 'rewards_history_credit_pending',
      'rewards_m_scan', 'rewards_m_monthly', 'rewards_m_guardian_pro',
      'rewards_m_rootz_pro', 'rewards_m_rootz_lite', 'rewards_how_title',
      'rewards_how_1', 'rewards_how_2', 'rewards_how_3',
    ];
    for (const k of keys) {
      expect(typeof en[k as keyof typeof en]).toBe('string');
      expect((en[k as keyof typeof en] as string).length).toBeGreaterThan(0);
    }
  });
});
