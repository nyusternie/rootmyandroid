/**
 * The Hermes streams regression (the 2026-12-29 launch-crash class).
 *
 * ROOT CAUSE, paid for live on redfin: the entire @yume-chan ADB stack
 * WRAPS THE GLOBAL WHATWG stream classes — packages/stream-extra/esm/
 * stream.js reads `const { ReadableStream } = globalThis` at MODULE
 * EVALUATION and then touches `ReadableStream.from` — so a runtime
 * without the globals crashes the module load itself. Hermes/RN ships
 * no ReadableStream/WritableStream/TransformStream (RN DOES ship
 * AbortController via setUpXHR.js, so that one is safe). Node ships
 * the streams — which is exactly why the jest suite was structurally
 * blind to this class while the release APK crashed at launch
 * ("[runtime not ready]: TypeError: Cannot read property 'from' of
 * undefined", 2× in the crash buffer).
 *
 * These tests SIMULATE Hermes by deleting the globals from the jest
 * environment (jest runs in Node, which has them) and then prove:
 *   1. THE BUG — the yume chain really does crash without the globals
 *      (this is the reproduction jest could never give us before);
 *   2. THE CURE — after `web-streams-polyfill/polyfill` installs the
 *      globals, the whole chain (stream-extra + adb) evaluates clean.
 *
 * The polyfill import in index.js MUST stay the first import of the
 * app entry file; if it moves after anything that (transitively)
 * touches the ADB chain, the launch crash returns on device while
 * every test here stays green.
 */

const STREAM_GLOBALS = ['ReadableStream', 'WritableStream', 'TransformStream'] as const;

describe('the Hermes streams environment (the 2026-12-29 launch-crash regression)', () => {
  let saved: Record<string, unknown> = {};

  const deleteStreamGlobals = (): void => {
    for (const key of STREAM_GLOBALS) {
      saved[key] = (globalThis as Record<string, unknown>)[key];
      delete (globalThis as Record<string, unknown>)[key];
    }
  };

  const restoreStreamGlobals = (): void => {
    for (const key of STREAM_GLOBALS) {
      (globalThis as Record<string, unknown>)[key] = saved[key];
    }
    saved = {};
  };

  afterEach(() => {
    restoreStreamGlobals();
  });

  it('THE BUG: the yume chain crashes at module load without the stream globals', () => {
    deleteStreamGlobals();
    expect((globalThis as Record<string, unknown>).ReadableStream).toBeUndefined();

    jest.isolateModules(() => {
      expect(() => {
        require('@yume-chan/stream-extra');
      }).toThrow(/Cannot read propert/);
    });
  });

  it('THE CURE: the polyfill installs the globals and the whole ADB chain loads clean', () => {
    deleteStreamGlobals();
    expect((globalThis as Record<string, unknown>).ReadableStream).toBeUndefined();

    jest.isolateModules(() => {
      // The side-effect import: installs ReadableStream/WritableStream/
      // TransformStream on the global — the exact role it plays in the
      // app entry file.
      require('web-streams-polyfill/polyfill');

      expect((globalThis as Record<string, unknown>).ReadableStream).toBeDefined();
      expect((globalThis as Record<string, unknown>).WritableStream).toBeDefined();
      expect((globalThis as Record<string, unknown>).TransformStream).toBeDefined();

      // The yume stack's own requirements: `.from` (static) and the
      // async iterator on the prototype — the polyfill provides both,
      // so stream-extra's own wrap logic skips its patching paths.
      const streamExtra = require('@yume-chan/stream-extra');
      expect(typeof streamExtra.ReadableStream.from).toBe('function');

      // The full chain — the same evaluation that killed the launch:
      // @yume-chan/adb's tree pulls stream-extra + struct + event +
      // async through its index.
      const adb = require('@yume-chan/adb');
      expect(adb.Adb).toBeDefined();
      expect(adb.AdbDaemonTransport).toBeDefined();
    });
  });
});

/**
 * The Hermes encoding-streams regression (the 2026-12-29 POST-AUTH
 * crash class). The launch crash fixed by the polyfill above was the
 * stream classes; this one is one layer up and only fired AFTER a
 * fully successful auth + shell — the trace: CNXN → token → 12ms
 * native signature → pubkey → the user's Allow tap → 27KB of getprop
 * data → `new TextDecoderStream()` threw
 * "undefined cannot be used as a constructor" because
 * stream-extra/esm/encoding.js re-exports
 * `Global.TextDecoderStream`/`Global.TextEncoderStream` — globals Node
 * and browsers ship and Hermes does not. Same jest blindness as the
 * launch class: Node has the globals.
 *
 * Simulates Hermes by deleting the two globals, then proves the shim
 * module restores them with working round-trips (built on the
 * TextDecoder/TextEncoder Hermes DOES ship).
 */

describe('the Hermes encoding-streams environment (the 2026-12-29 post-auth-crash regression)', () => {
  const ENCODING_GLOBALS = ['TextDecoderStream', 'TextEncoderStream'] as const;
  let savedEncoding: Record<string, unknown> = {};

  const deleteEncodingGlobals = (): void => {
    for (const key of ENCODING_GLOBALS) {
      savedEncoding[key] = (globalThis as Record<string, unknown>)[key];
      delete (globalThis as Record<string, unknown>)[key];
    }
  };

  const restoreEncodingGlobals = (): void => {
    for (const key of ENCODING_GLOBALS) {
      (globalThis as Record<string, unknown>)[key] = savedEncoding[key];
    }
    savedEncoding = {};
  };

  afterEach(() => {
    restoreEncodingGlobals();
  });

  it('THE BUG: the library exports undefined globals — the constructor throws', () => {
    deleteEncodingGlobals();
    expect((globalThis as Record<string, unknown>).TextDecoderStream).toBeUndefined();

    jest.isolateModules(() => {
      // The library module-eval re-exports the (missing) globals.
      const encoding = require('@yume-chan/stream-extra/esm/encoding.js');
      expect(encoding.TextDecoderStream).toBeUndefined();
      expect(() => {
        // eslint-disable-next-line no-new
        new encoding.TextDecoderStream();
      }).toThrow(/cannot be used as a constructor|not a constructor|is not a constructor/);
    });
  });

  it('THE CURE: the shim restores both classes and round-trips bytes ↔ text', async () => {
    deleteEncodingGlobals();
    expect((globalThis as Record<string, unknown>).TextDecoderStream).toBeUndefined();

    let DecoderStreamCtor: unknown;
    let EncoderStreamCtor: unknown;
    jest.isolateModules(() => {
      // The streams polyfill first (the shim extends TransformStream),
      // then the shim — the exact entry-file import order.
      require('web-streams-polyfill/polyfill');
      require('../polyfill-encoding-streams');

      DecoderStreamCtor = (globalThis as Record<string, unknown>).TextDecoderStream;
      EncoderStreamCtor = (globalThis as Record<string, unknown>).TextEncoderStream;
    });
    expect(typeof DecoderStreamCtor).toBe('function');
    expect(typeof EncoderStreamCtor).toBe('function');

    // Round-trip: text → encoder stream → bytes → decoder stream → text.
    // Runtime shapes only (the classes are the shim's; the streams come
    // from the polyfill / Node) — kept deliberately untyped.
    const DecoderStream = DecoderStreamCtor as new (...args: unknown[]) => never;
    const EncoderStream = EncoderStreamCtor as new () => never;
    const StreamCtor = (globalThis as Record<string, unknown>).ReadableStream as new (...args: unknown[]) => never;
    const text = 'Pixel 3 — bootloader unlocked ✓';
    const src = new StreamCtor({
      start(controller: { enqueue(v: unknown): void; close(): void }) {
        controller.enqueue(text);
        controller.close();
      },
    });
    const piped = (src as { pipeThrough(t: unknown): { pipeThrough(t: unknown): unknown } })
      .pipeThrough(new (EncoderStream as unknown as new () => unknown)())
      .pipeThrough(new (DecoderStream as unknown as new () => unknown)());
    // Collect via pipeTo (the polyfill's streams carry no yume-chan
    // .toArray extension — that helper belongs to the wrapped classes).
    const WritableCtor = (globalThis as Record<string, unknown>).WritableStream as new (...args: unknown[]) => never;
    const chunks: string[] = [];
    const sink = new WritableCtor({
      write(chunk: string) {
        chunks.push(chunk);
      },
    });
    await (piped as { pipeTo(w: unknown): Promise<void> }).pipeTo(sink);
    expect(chunks.join('')).toBe(text);
  });
});
