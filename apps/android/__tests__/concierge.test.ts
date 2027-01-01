/**
 * apps/android/__tests__/concierge.test.ts — pure-core tests for the
 * Concierge tab's module (owner order 2026-12-28): the resume/verify code
 * parsers (ported from apps/web/src/lib/support-code.ts + support-verify.ts,
 * whose fixtures these mirror), the thread registry (support-threads.ts),
 * the author mapping (§4.1-F1), the email-nudge predicate, the send/guru
 * error classes, the nav-choice routing table (owner-confirmed 2026-12-28),
 * the quote-wire parser and the render-rows model. UI wiring
 * (screens/ConciergeScreen.tsx) is gate-10 + on-device territory.
 *
 * @format
 */

import {
  ConciergeChoice,
  ConciergeMessage,
  CONCIERGE_TEXT_METRICS,
  authorOf,
  conciergeTextMetrics,
  parseConciergeTextSize,
  buildRows,
  deriveThreadTitle,
  emailValid,
  guruErrorOf,
  gurusLockedOf,
  navTargetOf,
  nudgeDue,
  parseResumeCode,
  parseResumeToken,
  parseThreads,
  parseVerifyCode,
  recoveryInputValid,
  removeThread,
  resumeCodeFrom,
  resumedThreadTitle,
  rowHasChoices,
  sendErrorOf,
  serializeThreads,
  threadAgo,
  unwrap,
  upsertThread,
  zeroUsd,
  quoteInfoOf,
} from '../concierge';

const HEX32 = 'a'.repeat(32);
const HEX64 = 'b'.repeat(64);

function msg(partial: Partial<ConciergeMessage>): ConciergeMessage {
  return { id: 1, sender: 'visitor', body: 'hi', ts: 1700000000, ...partial };
}

describe('resume + verify code parsing (the web fixtures, ported)', () => {
  it('resumeCodeFrom is id ++ token (96 hex, one block)', () => {
    expect(resumeCodeFrom(HEX32, HEX64)).toBe(`${HEX32}${HEX64}`);
  });

  it('parseResumeCode accepts the canonical form and lenient pastes', () => {
    const code = resumeCodeFrom(HEX32, HEX64);
    expect(parseResumeCode(code)).toEqual({ id: HEX32, token: HEX64 });
    expect(parseResumeCode(`  ${code.toUpperCase()} `)).toEqual({ id: HEX32, token: HEX64 });
    expect(parseResumeCode(`${HEX32}-${HEX64}`)).toEqual({ id: HEX32, token: HEX64 });
    expect(parseResumeCode(`${HEX32} ${HEX64}`)).toEqual({ id: HEX32, token: HEX64 });
  });

  it('parseResumeCode rejects anything that cannot be the 96-hex save-code', () => {
    expect(parseResumeCode('')).toBeNull();
    expect(parseResumeCode(HEX64)).toBeNull(); // token alone is NOT the save-code
    expect(parseResumeCode('z'.repeat(96))).toBeNull();
    expect(parseResumeCode(`${HEX32}${HEX64}0`)).toBeNull(); // 97 hex
    expect(parseResumeCode('hello world')).toBeNull();
  });

  it('parseResumeToken takes the 64-hex emailed token (A2), leniently', () => {
    expect(parseResumeToken(HEX64)).toBe(HEX64);
    expect(parseResumeToken(` ${HEX64.toUpperCase()} `)).toBe(HEX64);
    expect(parseResumeToken(`${HEX32}${HEX64}`)).toBeNull(); // the save-code is not a token
    expect(parseResumeToken('nope')).toBeNull();
  });

  it('parseVerifyCode takes the 32-hex emailed code, leniently', () => {
    expect(parseVerifyCode(HEX32)).toBe(HEX32);
    expect(parseVerifyCode(`${HEX32}-`)).toBe(HEX32);
    expect(parseVerifyCode(HEX64)).toBeNull();
    expect(parseVerifyCode('123')).toBeNull();
  });

  it('recoveryInputValid accepts BOTH shapes (owner ruling 2026-12-09)', () => {
    expect(recoveryInputValid(resumeCodeFrom(HEX32, HEX64))).toBe(true);
    expect(recoveryInputValid(HEX64)).toBe(true);
    expect(recoveryInputValid('garbage')).toBe(false);
  });

  it('emailValid mirrors the api pattern', () => {
    expect(emailValid('you@example.com')).toBe(true);
    expect(emailValid('  you@example.com ')).toBe(true);
    expect(emailValid('nope')).toBe(false);
    expect(emailValid('a@b')).toBe(false);
    expect(emailValid('a b@c.d')).toBe(false);
  });
});

describe('the thread registry (support-threads.ts semantics)', () => {
  const meta = { id: HEX32, token: HEX64, title: 'Root question', lastTs: 100 };

  it('parseThreads: absent/corrupt storage degrades to an empty registry', () => {
    expect(parseThreads(null)).toEqual([]);
    expect(parseThreads(undefined)).toEqual([]);
    expect(parseThreads('not json')).toEqual([]);
    expect(parseThreads('{"id":1}')).toEqual([]); // not an array
    expect(parseThreads('[{"id":1}]')).toEqual([]); // bad record never poisons
    expect(parseThreads(serializeThreads([meta]))).toEqual([meta]);
  });

  it('upsertThread refreshes by id and moves the row to the head', () => {
    const a = { ...meta, id: 'a'.repeat(32) };
    const b = { ...meta, id: 'b'.repeat(32), title: 'B' };
    const refreshed = { ...a, title: 'A2' };
    expect(upsertThread([a, b], refreshed)).toEqual([refreshed, b]);
  });

  it('removeThread drops by id only', () => {
    const a = { ...meta, id: 'c'.repeat(32) };
    expect(removeThread([a, meta], a.id)).toEqual([meta]);
  });

  it('resumedThreadTitle keeps a known id’s title, falls back otherwise', () => {
    expect(resumedThreadTitle([meta], HEX32, 'Resumed conversation')).toBe('Root question');
    expect(resumedThreadTitle([], HEX32, 'Resumed conversation')).toBe('Resumed conversation');
  });

  it('deriveThreadTitle: collapsed, trimmed, capped at 48 — localized fallback on empty', () => {
    expect(deriveThreadTitle('  What   about\n\nrooting?  ', 'New conversation')).toBe('What about rooting?');
    expect(deriveThreadTitle('x'.repeat(200), 'New conversation')).toBe(`${'x'.repeat(47)}…`);
    expect(deriveThreadTitle('   ', 'New conversation')).toBe('New conversation');
  });

  it('threadAgo buckets: just now / minutes / hours / days', () => {
    expect(threadAgo(1000, 1000)).toEqual({ kind: 'now', n: 0 });
    expect(threadAgo(1000, 1000 + 59)).toEqual({ kind: 'now', n: 0 });
    expect(threadAgo(1000, 1000 + 61)).toEqual({ kind: 'min', n: 1 });
    expect(threadAgo(1000, 1000 + 3600 + 30)).toEqual({ kind: 'hour', n: 1 });
    expect(threadAgo(1000, 1000 + 2 * 86400)).toEqual({ kind: 'day', n: 2 });
  });
});

describe('author mapping (§4.1-F1) + choice gating', () => {
  it('author wins; admin→team, system→system, visitor default', () => {
    expect(authorOf(msg({ sender: 'admin' }))).toBe('team');
    expect(authorOf(msg({ sender: 'system' }))).toBe('system');
    expect(authorOf(msg({ sender: 'visitor' }))).toBe('visitor');
    expect(authorOf(msg({ sender: 'admin', author: 'sage' }))).toBe('sage');
  });

  it('rowHasChoices: shape-gated (sage|elder|hazel|system), failed turns never carry', () => {
    const choices: ConciergeChoice[] = [{ label: 'Go', kind: 'nav', route: '/scan' }];
    expect(rowHasChoices(msg({ sender: 'system', choices }))).toBe(true);
    // The pending-order close (2027-01-01): a system row with a checkout
    // choice (the plan id rides the choice) renders its button.
    const checkout: ConciergeChoice[] = [{ label: 'Pay with PayPal — Rootz LITE · $2.00', kind: 'checkout', plan: 'rootz_lite' }];
    expect(rowHasChoices(msg({ sender: 'system', choices: checkout }))).toBe(true);
    expect(rowHasChoices(msg({ sender: 'admin', author: 'sage', choices }))).toBe(true);
    expect(rowHasChoices(msg({ sender: 'visitor', choices }))).toBe(false); // visitor never has choices
    expect(
      rowHasChoices(
        msg({ sender: 'admin', author: 'sage', guru: { name: 'Sage', status: 'failed', chargeUsd: null, cachedShare: null }, choices }),
      ),
    ).toBe(false);
  });
});

describe('the email-nudge predicate (the 2026-12-22 amendment)', () => {
  const base = {
    hasSession: true,
    nudgeDone: false,
    verifyOpen: false,
    statusOpen: true,
    lastVisitorTs: 1000,
    lastGuruTs: 0,
    pendingGuru: false,
    hasTeamMessage: false,
    nowS: 1000 + 61,
  };
  it('fires once a minute passes with the visitor’s own message unanswered', () => {
    expect(nudgeDue(base)).toBe(true);
  });
  it('never fires: no session, done, verify open, closed, no message, fresh enough', () => {
    expect(nudgeDue({ ...base, hasSession: false })).toBe(false);
    expect(nudgeDue({ ...base, nudgeDone: true })).toBe(false);
    expect(nudgeDue({ ...base, verifyOpen: true })).toBe(false);
    expect(nudgeDue({ ...base, statusOpen: false })).toBe(false);
    expect(nudgeDue({ ...base, lastVisitorTs: 0 })).toBe(false);
    expect(nudgeDue({ ...base, nowS: 1000 + 59 })).toBe(false);
  });
  it('a team reply or a newer Guru answer or a mid-flight turn means someone IS responding', () => {
    expect(nudgeDue({ ...base, hasTeamMessage: true })).toBe(false);
    expect(nudgeDue({ ...base, lastGuruTs: 1001 })).toBe(false);
    expect(nudgeDue({ ...base, pendingGuru: true })).toBe(false);
  });
});

describe('the USD verbatim-string law (§4.1-F2)', () => {
  it('zeroUsd matches the verbatim zero shapes only', () => {
    expect(zeroUsd('0')).toBe(true);
    expect(zeroUsd('0.00')).toBe(true);
    expect(zeroUsd('0.000000')).toBe(true);
    expect(zeroUsd(' 0.00 ')).toBe(true);
    expect(zeroUsd('1.00')).toBe(false);
    expect(zeroUsd('0.001')).toBe(false);
    expect(zeroUsd('')).toBe(false);
    expect(zeroUsd(null)).toBe(false);
  });

  it('quoteInfoOf: mode + balance + the ASSISTED-only zero flag', () => {
    expect(quoteInfoOf({ mode: 'automated', balanceUsd: '0.00' })).toEqual({
      mode: 'automated',
      balanceUsd: '0.00',
      balanceZero: false, // plan-covered is never "empty"
    });
    expect(quoteInfoOf({ mode: 'assisted', balanceUsd: '0.00' })).toEqual({
      mode: 'assisted',
      balanceUsd: '0.00',
      balanceZero: true,
    });
    expect(quoteInfoOf({ mode: 'assisted', balanceUsd: '2.500000' })).toEqual({
      mode: 'assisted',
      balanceUsd: '2.500000',
      balanceZero: false,
    });
    expect(quoteInfoOf({})).toEqual({ mode: null, balanceUsd: null, balanceZero: false });
    expect(quoteInfoOf({ mode: 'weird', balanceUsd: 1 })).toEqual({
      mode: null,
      balanceUsd: '1',
      balanceZero: false,
    });
  });
});

describe('the Concierge conversation text size (owner order 2027-01-01)', () => {
  it('defaults to medium (16/24 — a little larger than the old 14/20)', () => {
    expect(parseConciergeTextSize(null)).toBe('medium');
    expect(parseConciergeTextSize(undefined)).toBe('medium');
    expect(parseConciergeTextSize('')).toBe('medium');
    expect(parseConciergeTextSize('huge')).toBe('medium');
    expect(parseConciergeTextSize('small')).toBe('small');
    expect(parseConciergeTextSize('large')).toBe('large');
    expect(conciergeTextMetrics('medium')).toEqual(CONCIERGE_TEXT_METRICS.medium);
    expect(conciergeTextMetrics('medium')).toEqual({ fontSize: 16, lineHeight: 24 });
    expect(conciergeTextMetrics('small')).toEqual({ fontSize: 14, lineHeight: 20 });
    expect(conciergeTextMetrics('large')).toEqual({ fontSize: 18, lineHeight: 26 });
  });
});

describe('the GURU-billed persona lock (owner order 2027-01-01)', () => {
  const base = {
    signedIn: true,
    guruSupported: true,
    guruBalance: '0.000000',
    balanceZero: false,
    hasActivePlan: false,
  };

  it('locks only when NO GURU and NO active plan', () => {
    expect(gurusLockedOf(base)).toBe(true);
    expect(gurusLockedOf({ ...base, guruBalance: '0' })).toBe(true);
    expect(gurusLockedOf({ ...base, guruBalance: '1.500000' })).toBe(false);
    expect(gurusLockedOf({ ...base, hasActivePlan: true })).toBe(false);
    expect(gurusLockedOf({ ...base, balanceZero: true, guruBalance: null })).toBe(true);
  });

  it('unknown data never locks — fail-open, never a false grey-out', () => {
    expect(gurusLockedOf({ ...base, guruBalance: null })).toBe(false);
    expect(gurusLockedOf({ ...base, hasActivePlan: null })).toBe(false);
    expect(gurusLockedOf({ ...base, signedIn: false })).toBe(false);
    expect(gurusLockedOf({ ...base, guruSupported: false })).toBe(false);
  });
});

describe('the send/create error classes (the widget’s note mapping)', () => {
  const errOf = (code: string, error?: string) =>
    Object.assign(new Error(error || `HTTP ${code}`), { code, error, data: null });

  it('503 + support_not_configured = down; 429 = rate; 409 = closed; 401/404 = stale', () => {
    expect(sendErrorOf(errOf('503'))).toBe('down');
    expect(sendErrorOf(errOf('200', 'support_not_configured'))).toBe('down');
    expect(sendErrorOf(errOf('429'))).toBe('rate');
    expect(sendErrorOf(errOf('409'))).toBe('closed');
    expect(sendErrorOf(errOf('401'))).toBe('stale');
    expect(sendErrorOf(errOf('404'))).toBe('stale');
    expect(sendErrorOf(errOf('500'))).toBe('generic');
    expect(sendErrorOf(new Error('network'))).toBe('generic');
  });
});

describe('the guru error classes (handleGuruError)', () => {
  const guruErr = (error?: string, code?: string, data?: object) =>
    Object.assign(new Error(error || 'x'), { code, error, data });

  it('account_not_found / pending / closed slugs map to their classes', () => {
    expect(guruErrorOf(guruErr('account_not_found'))).toEqual({ kind: 'account' });
    expect(guruErrorOf(guruErr('guru_turn_pending'))).toEqual({ kind: 'pending' });
    expect(guruErrorOf(guruErr('conversation_closed'))).toEqual({ kind: 'closed' });
  });

  it('402 keeps the wire’s USD strings EXACT — never parsed', () => {
    const e = guruErr('insufficient_guru_balance', '402', { requiredUsd: '0.45', balanceUsd: '0.10' });
    expect(guruErrorOf(e)).toEqual({
      kind: 'insufficient',
      requiredUsd: '0.45',
      balanceUsd: '0.10',
    });
  });

  it('404 = capability loss (the pre-BE-1 degrade); anything else = generic', () => {
    expect(guruErrorOf(guruErr('not_found', '404'))).toEqual({ kind: 'capability' });
    expect(guruErrorOf(guruErr('boom', '500'))).toEqual({ kind: 'generic' });
  });
});

describe('the nav-choice routing table (owner-confirmed 2026-12-28)', () => {
  it("'/scan' → the app's own Scan tab", () => {
    expect(navTargetOf('/scan')).toEqual({ kind: 'scan' });
    expect(navTargetOf('/scan/')).toEqual({ kind: 'scan' });
    expect(navTargetOf('scan')).toEqual({ kind: 'scan' });
  });
  it('every other route → the website guidance sheet (NO in-app links)', () => {
    expect(navTargetOf('/pay')).toEqual({ kind: 'web', path: '/pay' });
    expect(navTargetOf('/guru')).toEqual({ kind: 'web', path: '/guru' });
    expect(navTargetOf('/pricing')).toEqual({ kind: 'web', path: '/pricing' });
    expect(navTargetOf('/guides')).toEqual({ kind: 'web', path: '/guides' });
    expect(navTargetOf('/account')).toEqual({ kind: 'web', path: '/account' });
  });
  it('a missing route is inert', () => {
    expect(navTargetOf(undefined)).toBeNull();
    expect(navTargetOf('')).toBeNull();
  });
  it('non-Play installs route the pricing/upgrade choices to the in-app Pricing screen (owner ruling 2026-12-30)', () => {
    expect(navTargetOf('/pricing', { allowPricing: true })).toEqual({ kind: 'pricing', path: '/pricing' });
    expect(navTargetOf('/rootz/', { allowPricing: true })).toEqual({ kind: 'pricing', path: '/rootz/' });
    expect(navTargetOf('/guardian-angel', { allowPricing: true })).toEqual({ kind: 'pricing', path: '/guardian-angel' });
    expect(navTargetOf('/scan', { allowPricing: true })).toEqual({ kind: 'scan' });
  });
  it('Play-installed builds keep the website guidance sheet even for pricing routes', () => {
    expect(navTargetOf('/pricing', { allowPricing: false })).toEqual({ kind: 'web', path: '/pricing' });
    expect(navTargetOf('/rootz')).toEqual({ kind: 'web', path: '/rootz' });
  });
  it('the non-pricing routes stay on the website guidance sheet even with the funnel on', () => {
    expect(navTargetOf('/account', { allowPricing: true })).toEqual({ kind: 'web', path: '/account' });
    expect(navTargetOf('/guides', { allowPricing: true })).toEqual({ kind: 'web', path: '/guides' });
  });
  it('the /guru route opens the in-app GURU Energy screen with the funnel on (owner order 2027-01-01)', () => {
    expect(navTargetOf('/guru', { allowPricing: true })).toEqual({ kind: 'guru', path: '/guru' });
    expect(navTargetOf('/guru/', { allowPricing: true })).toEqual({ kind: 'guru', path: '/guru/' });
    expect(navTargetOf('/guru', { allowPricing: false })).toEqual({ kind: 'web', path: '/guru' });
    expect(navTargetOf('/guru')).toEqual({ kind: 'web', path: '/guru' });
  });
});

describe('the render-rows model (buildRows)', () => {
  const sageRow = msg({ id: 2, sender: 'admin', author: 'sage' });
  const visitorRow = msg({ id: 1 });

  it('the transparency note inserts once, before the FIRST Sage row', () => {
    const rows = buildRows([visitorRow, sageRow, msg({ id: 3, sender: 'admin', author: 'sage' })], {});
    expect(rows.map(r => r.kind)).toEqual(['msg', 'transparency', 'msg', 'msg']);
  });

  it('no Sage row, no transparency note', () => {
    expect(buildRows([visitorRow], {}).map(r => r.kind)).toEqual(['msg']);
  });

  it('the save-code card rides at the tail only while the creation flag lives', () => {
    expect(buildRows([visitorRow], { saveCodeFor: HEX32 }).map(r => r.kind)).toEqual(['msg', 'savecode']);
    expect(buildRows([visitorRow], {}).map(r => r.kind)).toEqual(['msg']);
  });

  it('a local note lands at the tail; the pending thinking row is always last', () => {
    const pg = { guru: 'sage' as const, name: 'Sage' as const, submitted_ts: 1 };
    const rows = buildRows([visitorRow], { localNote: 'confirmed', pending: pg });
    expect(rows.map(r => r.kind)).toEqual(['msg', 'localnote', 'pending']);
    expect(rows[2]).toEqual({ kind: 'pending', pg });
  });
});

describe('the wire envelope (request/unwrap)', () => {
  it('unwrap throws ApiError with the status-string code + error slug + raw data', async () => {
    const err = await unwrap(Promise.resolve({ ok: false, status: 402, data: { error: 'insufficient_guru_balance', requiredUsd: '0.45' } })).catch(e => e);
    expect(err.code).toBe('402');
    expect(err.error).toBe('insufficient_guru_balance');
    expect(err.data.requiredUsd).toBe('0.45');
    expect(err.message).toBe('insufficient_guru_balance');
  });
  it('unwrap returns the data on ok', async () => {
    await expect(unwrap(Promise.resolve({ ok: true, status: 200, data: { fine: 1 } }))).resolves.toEqual({ fine: 1 });
  });
});
