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
