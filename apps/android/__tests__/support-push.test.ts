/**
 * apps/android/__tests__/support-push.test.ts — pure-core tests for the
 * Concierge Pushy push lane (owner order 2026-12-30): the registration
 * wire client (POST /v1/support/conversations/{id}/push-devices, the
 * visitor bearer — the api half shipped same day), the Pushy listener
 * payload normalizer (string|object per the RN bridge), and the
 * registered-device bookkeeping (a Pushy token change re-registers every
 * conversation; the regs pref makes a mount O(new)). The native bridge
 * (pushy.ts) is jest-stubbed territory — gate-10 + on-device.
 *
 * @format
 */

import {
  parsePushRegs,
  parseSupportPush,
  pushPayloadObject,
  pushRegsAfter,
  pushRegsPending,
  registerSupportPushDevice,
  serializePushRegs,
  SUPPORT_PUSH_PLATFORM,
  SUPPORT_PUSH_TYPE,
} from '../support-push';

const HEX32 = 'a'.repeat(32);
const HEX64 = 'b'.repeat(64);
const PUSHY_TOKEN = 'c0ffee1234567890c0ffee'; // the Pushy sample shape (22 chars)

describe('the registration wire (api support.js registerPushDevice)', () => {
  const fetchHolder = globalThis as unknown as { fetch: unknown };
  const realFetch = fetchHolder.fetch;
  afterEach(() => {
    fetchHolder.fetch = realFetch;
  });

  function mockFetch(status: number, body: unknown) {
    const calls: Array<[string, RequestInit | undefined]> = [];
    fetchHolder.fetch = jest.fn(async (url: string, init?: RequestInit) => {
      calls.push([url, init]);
      return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
      } as unknown as Response;
    });
    return calls;
  }

  it('POSTs device_token + platform with the visitor bearer', async () => {
    const calls = mockFetch(200, { ok: true, registered: true });
    const res = await registerSupportPushDevice({
      conversationId: HEX32,
      token: HEX64,
      deviceToken: PUSHY_TOKEN,
    });
    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);
    expect(res.data.registered).toBe(true);
    expect(calls.length).toBe(1);
    const [url, init] = calls[0];
    expect(url).toBe(
      `https://rootmyandroid.com/v1/support/conversations/${HEX32}/push-devices`,
    );
    expect(init?.method).toBe('POST');
    const headers = (init?.headers ?? {}) as Record<string, string>;
    expect(headers['x-support-token']).toBe(HEX64);
    expect(headers['content-type']).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toEqual({
      device_token: PUSHY_TOKEN,
      platform: SUPPORT_PUSH_PLATFORM,
    });
  });

  it('never throws — the 401 shape resolves through the envelope', async () => {
    mockFetch(401, { ok: false, error: 'unauthorized' });
    const res = await registerSupportPushDevice({
      conversationId: HEX32,
      token: 'f'.repeat(64),
      deviceToken: PUSHY_TOKEN,
    });
    expect(res.ok).toBe(false);
    expect(res.status).toBe(401);
  });

  it('network death resolves {ok:false,status:0} (best-effort sweep)', async () => {
    fetchHolder.fetch = jest.fn(async () => {
      throw new Error('offline');
    });
    const res = await registerSupportPushDevice({
      conversationId: HEX32,
      token: HEX64,
      deviceToken: PUSHY_TOKEN,
    });
    expect(res).toEqual({ ok: false, status: 0, data: null });
  });
});

describe('parseSupportPush (the Pushy RN listener contract: string | object)', () => {
  const WIRE = {
    type: SUPPORT_PUSH_TYPE,
    conversation_id: HEX32,
    title: 'New reply in your Concierge',
    message: 'The Root My Android team replied — open Concierge to read it.',
  };

  it('takes the object form — support_reply + the conversation id', () => {
    const p = parseSupportPush(WIRE);
    expect(p).not.toBeNull();
    expect(p!.isSupportReply).toBe(true);
    expect(p!.conversationId).toBe(HEX32);
    expect(p!.title).toBe(WIRE.title);
    expect(p!.message).toBe(WIRE.message);
  });

  it('takes the JSON-string form (the d.ts string|object union)', () => {
    const p = parseSupportPush(JSON.stringify(WIRE));
    expect(p).not.toBeNull();
    expect(p!.isSupportReply).toBe(true);
    expect(p!.conversationId).toBe(HEX32);
  });

  it('a non-support type renders the wire strings verbatim (future api types)', () => {
    const p = parseSupportPush({ type: 'something_new', title: 'T', message: 'M' });
    expect(p!.isSupportReply).toBe(false);
    expect(p!.conversationId).toBeNull();
    expect(p!.title).toBe('T');
    expect(p!.message).toBe('M');
  });

  it('null on garbage — never a fabricated alert', () => {
    expect(parseSupportPush('not json')).toBeNull();
    expect(parseSupportPush(42)).toBeNull();
    expect(parseSupportPush(null)).toBeNull();
    expect(parseSupportPush({})).toBeNull(); // nothing displayable
    expect(parseSupportPush({ unrelated: 'shape' })).toBeNull();
  });

  it('pushPayloadObject keeps the ORIGINAL wire keys for the notify round-trip', () => {
    const obj = pushPayloadObject(JSON.stringify(WIRE));
    expect(obj).toEqual(WIRE); // conversation_id survives for the tap re-parse
    expect(pushPayloadObject(WIRE)).toEqual(WIRE);
    expect(pushPayloadObject('nope{')).toBeNull();
  });
});

describe('the regs bookkeeping (which (token, conversation) pairs already POSTed)', () => {
  it('parsePushRegs: absent/corrupt storage degrades to null (self-healing)', () => {
    expect(parsePushRegs(null)).toBeNull();
    expect(parsePushRegs(undefined)).toBeNull();
    expect(parsePushRegs('not json')).toBeNull();
    expect(parsePushRegs('{"token":"x"}')).toBeNull(); // ids not an array
    expect(parsePushRegs('{"token":"x","ids":[1]}')).toBeNull(); // non-string id
    const regs = { token: PUSHY_TOKEN, ids: [HEX32] };
    expect(parsePushRegs(serializePushRegs(regs))).toEqual(regs);
  });

  it('pushRegsPending: no record or a CHANGED Pushy token re-registers ALL', () => {
    expect(pushRegsPending(null, PUSHY_TOKEN, [HEX32, 'c'.repeat(32)])).toEqual([
      HEX32,
      'c'.repeat(32),
    ]);
    const regs = { token: 'old-token-1234567890', ids: [HEX32] };
    expect(pushRegsPending(regs, PUSHY_TOKEN, [HEX32])).toEqual([HEX32]);
  });

  it('pushRegsPending: a matching token is O(new) — recorded ids never re-POST', () => {
    const regs = { token: PUSHY_TOKEN, ids: [HEX32, 'c'.repeat(32)] };
    expect(pushRegsPending(regs, PUSHY_TOKEN, [HEX32, 'c'.repeat(32)])).toEqual([]);
    expect(pushRegsPending(regs, PUSHY_TOKEN, [HEX32, 'd'.repeat(32)])).toEqual(['d'.repeat(32)]);
  });

  it('pushRegsAfter: records the id under the token of record, deduped', () => {
    const first = pushRegsAfter(null, PUSHY_TOKEN, HEX32);
    expect(first).toEqual({ token: PUSHY_TOKEN, ids: [HEX32] });
    const again = pushRegsAfter(first, PUSHY_TOKEN, HEX32);
    expect(again).toEqual({ token: PUSHY_TOKEN, ids: [HEX32] }); // no dupes
    const second = pushRegsAfter(again, PUSHY_TOKEN, 'd'.repeat(32));
    expect(second.ids).toEqual([HEX32, 'd'.repeat(32)]);
    // a token change starts a fresh id list under the new token
    const rotated = pushRegsAfter(second, 'new-token-1234567890', 'd'.repeat(32));
    expect(rotated).toEqual({ token: 'new-token-1234567890', ids: ['d'.repeat(32)] });
  });
});
