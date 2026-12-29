// src/lib/guru-statement.test.ts — the statement-wire twin of the app's
// parser tests (apps.test.ts parseGuruStatement family): the same wire
// shape, the same fail-closed rules, µGURU strings kept verbatim.
import { describe, expect, it } from 'vitest';
import {
  formatGuruDelta,
  ledgerClassOf,
  parseGuruStatement,
  statementWhen,
  type GuruLedgerRow,
} from './guru-statement';

describe('guru-statement (the /v1/guru wire)', () => {
  it('parseGuruStatement: the wire shape, µGURU strings kept verbatim', () => {
    const body = {
      ok: true,
      account_number: '1234 5678 9012 3456',
      guru_balance: '1336501',
      recent: [
        {
          delta: '-330000',
          balance_after: '1336501',
          kind: 'agent_turn',
          service: 'elder',
          reference: 'ai:req_abc',
          created_at: '2026-12-28T00:13:17.000Z',
        },
        {
          delta: '2500000',
          balance_after: '1666501',
          kind: 'purchase',
          service: null,
          reference: 'pay_123',
          created_at: '2026-12-27T18:00:00.000Z',
        },
        {
          delta: '150000',
          balance_after: '4166501',
          kind: 'referral',
          service: 'referral:first_scan',
          reference: '9999...',
          created_at: '2026-12-20T10:00:00.000Z',
        },
      ],
    };
    const parsed = parseGuruStatement(body);
    expect(parsed?.balanceMicro).toBe('1336501');
    expect(parsed?.rows).toHaveLength(3);
    expect(parsed?.rows[0]).toEqual({
      deltaMicro: '-330000',
      balanceAfterMicro: '1336501',
      kind: 'agent_turn',
      agent: 'elder',
      createdAtIso: '2026-12-28T00:13:17.000Z',
    });
    expect(parsed?.rows[1].kind).toBe('purchase');
    expect(parsed?.rows[1].agent).toBeNull();
    expect(parsed?.rows[2].kind).toBe('referral');
  });

  it('parseGuruStatement: non-conforming shapes are null, malformed rows skipped', () => {
    expect(parseGuruStatement(null)).toBeNull();
    expect(parseGuruStatement({})).toBeNull(); // no ok
    expect(parseGuruStatement({ ok: false, guru_balance: '1' })).toBeNull();
    expect(parseGuruStatement({ ok: true, guru_balance: '1.5' })).toBeNull(); // not integer µGURU
    const parsed = parseGuruStatement({
      ok: true,
      guru_balance: '0',
      recent: [
        { delta: 'oops', balance_after: '1', kind: 'purchase', created_at: '' }, // skipped
        { delta: '100', balance_after: '100', kind: 'unknown_kind', created_at: 'x' }, // kept as unknown
        'garbage', // skipped
      ],
    });
    expect(parsed?.rows).toHaveLength(1);
    expect(parsed?.rows[0].kind).toBe('unknown');
    expect(parsed?.rows[0].agent).toBeNull();
    // The turn agent slug only rides agent_turn rows.
    expect(
      parseGuruStatement({
        ok: true,
        guru_balance: '0',
        recent: [{ delta: '1', balance_after: '1', kind: 'purchase', service: 'sage' }],
      })?.rows[0].agent,
    ).toBeNull();
  });

  it('ledgerClassOf: kind + agent slug drive the display class', () => {
    const row = (kind: string, service: string | null): GuruLedgerRow =>
      ({
        deltaMicro: '1',
        balanceAfterMicro: '1',
        kind,
        agent:
          kind === 'agent_turn' && (service === 'sage' || service === 'elder')
            ? (service as 'sage' | 'elder')
            : null,
        createdAtIso: '',
      }) as GuruLedgerRow;
    expect(ledgerClassOf(row('purchase', null))).toBe('topup');
    expect(ledgerClassOf(row('agent_turn', 'sage'))).toBe('turn_sage');
    expect(ledgerClassOf(row('agent_turn', 'elder'))).toBe('turn_elder');
    expect(ledgerClassOf(row('agent_turn', null))).toBe('other');
    expect(ledgerClassOf(row('referral', null))).toBe('referral');
    expect(ledgerClassOf(row('redeem', null))).toBe('voucher');
    expect(ledgerClassOf(row('weird', null))).toBe('other');
  });

  it('formatGuruDelta: signed 6-decimal display, point inserted, never Number()', () => {
    expect(formatGuruDelta('-330000')).toBe('−0.330000');
    expect(formatGuruDelta('2500000')).toBe('+2.500000');
    expect(formatGuruDelta('0')).toBe('+0.000000');
    expect(formatGuruDelta('-1')).toBe('−0.000001');
    expect(formatGuruDelta('abc')).toBe('+0.000000');
    expect(formatGuruDelta('')).toBe('+0.000000');
  });

  it('statementWhen: locale-neutral local stamp; malformed → empty', () => {
    const when = statementWhen('2026-12-28T00:13:17.000Z');
    expect(/^[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}$/.test(when)).toBe(true);
    expect(statementWhen('not a date')).toBe('');
  });
});
