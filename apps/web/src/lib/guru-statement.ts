// src/lib/guru-statement.ts — the /v1/guru statement wire (balance + the
// 20 most recent guru_ledger rows). The TS twin of the app's parser
// (apps.ts parseGuruStatement — same wire, same rules; the API half lives
// in rootmyandroid-api getGuruBalance). µGURU integer strings are kept
// VERBATIM — never Number(), never floats; the display inserts a decimal
// point six from the right (r.38).
//
// Wire: POST /v1/guru {account_number} → { ok, account_number,
// guru_balance: '1336501', recent: [{ delta, balance_after, kind,
// service, reference, created_at }] } — kind ∈ purchase | agent_turn |
// redeem | referral (anything else parses as 'unknown'); the agent slug
// (sage | elder) only rides agent_turn rows.

export interface GuruLedgerRow {
  deltaMicro: string;
  balanceAfterMicro: string;
  kind: 'purchase' | 'agent_turn' | 'redeem' | 'referral' | 'unknown';
  agent: 'sage' | 'elder' | null;
  createdAtIso: string;
}

export interface GuruStatement {
  balanceMicro: string;
  rows: GuruLedgerRow[];
}

/** Parse the /v1/guru statement wire. Non-conforming shapes → null (the
 *  caller renders nothing rather than invented data); malformed rows are
 *  skipped, never guessed into shape. */
export function parseGuruStatement(body: unknown): GuruStatement | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return null;
  const balanceRaw = typeof b.guru_balance === 'string' ? b.guru_balance.trim() : '';
  if (!/^-?\d+$/.test(balanceRaw)) return null;
  const rows: GuruLedgerRow[] = [];
  if (Array.isArray(b.recent)) {
    for (const raw of b.recent) {
      if (typeof raw !== 'object' || raw === null) continue;
      const r = raw as Record<string, unknown>;
      const delta = typeof r.delta === 'string' ? r.delta.trim() : '';
      const after = typeof r.balance_after === 'string' ? r.balance_after.trim() : '';
      if (!/^-?\d+$/.test(delta) || !/^-?\d+$/.test(after)) continue;
      const kindRaw = typeof r.kind === 'string' ? r.kind : '';
      const kind =
        kindRaw === 'purchase' || kindRaw === 'agent_turn' || kindRaw === 'redeem' || kindRaw === 'referral'
          ? kindRaw
          : 'unknown';
      const service = typeof r.service === 'string' ? r.service : '';
      rows.push({
        deltaMicro: delta,
        balanceAfterMicro: after,
        kind,
        agent: kind === 'agent_turn' && (service === 'sage' || service === 'elder') ? service : null,
        createdAtIso: typeof r.created_at === 'string' ? r.created_at : '',
      });
    }
  }
  return { balanceMicro: balanceRaw, rows };
}

/** The display class for a ledger row — drives the localized label
 *  (kind first; the agent slug names the turn row; the referral
 *  milestone key stays unrendered — masked, like every account number). */
export type LedgerClass = 'topup' | 'turn_sage' | 'turn_elder' | 'referral' | 'voucher' | 'other';

export function ledgerClassOf(row: GuruLedgerRow): LedgerClass {
  if (row.kind === 'purchase') return 'topup';
  if (row.kind === 'agent_turn') {
    if (row.agent === 'sage') return 'turn_sage';
    if (row.agent === 'elder') return 'turn_elder';
  }
  if (row.kind === 'referral') return 'referral';
  if (row.kind === 'redeem') return 'voucher';
  return 'other';
}

/** Signed 6-decimal µGURU display — '−0.330000' / '+2.500000'. The minus
 *  is the true minus sign (U+2212); malformed input → '+0.000000' (never
 *  a crash, never an invented magnitude). */
export function formatGuruDelta(micro: string): string {
  if (!/^-?\d+$/.test(micro.trim())) return '+0.000000';
  const m = micro.trim();
  const negative = m.startsWith('-');
  const digits = (negative ? m.slice(1) : m).padStart(7, '0');
  return `${negative ? '−' : '+'}${digits.slice(0, -6)}.${digits.slice(-6)}`;
}

/** Locale-neutral statement timestamp: '2026-12-28 00:13' (local time —
 *  the user's own activity clock). Malformed input → '' (the row renders
 *  without a stamp rather than an invented one). */
export function statementWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
