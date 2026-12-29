/**
 * WHATWG encoding-streams polyfill for Hermes (2026-12-29, the post-auth
 * crash). The @yume-chan stack re-exports the GLOBALS
 * (stream-extra/esm/encoding.js: `export const TextDecoderStream =
 * Global.TextDecoderStream`), so the identity read's
 * `.pipeThrough(new TextDecoderStream())` threw
 * "undefined cannot be used as a constructor" AFTER a fully successful
 * auth + shell — trace: CNXN -> token -> 12ms native signature -> pubkey
 * -> the user's Allow -> 27KB of getprop data -> constructor crash.
 * Node ships the globals (jest green); browsers ship them (the web
 * scanner works); Hermes does not. Hermes DOES ship TextDecoder /
 * TextEncoder (the CNXN banner decoded in the same trace) — these
 * shims build the missing stream wrappers on the primitives that exist.
 *
 * Import AFTER 'web-streams-polyfill/polyfill': the TransformStream base
 * class must exist before these classes extend it.
 */

/* A polyfill file: referencing the very globals it installs is its job
 * (the read side is the typeof guard). */
/* eslint-disable no-undef */

if (typeof globalThis.TextDecoderStream !== 'function') {
  globalThis.TextDecoderStream = class TextDecoderStream extends TransformStream {
    constructor(label, options) {
      const decoder = new TextDecoder(label, options);
      super({
        transform(chunk, controller) {
          controller.enqueue(decoder.decode(chunk, { stream: true }));
        },
        flush(controller) {
          controller.enqueue(decoder.decode());
        },
      });
    }
  };
}

if (typeof globalThis.TextEncoderStream !== 'function') {
  globalThis.TextEncoderStream = class TextEncoderStream extends TransformStream {
    constructor() {
      const encoder = new TextEncoder();
      super({
        transform(chunk, controller) {
          controller.enqueue(encoder.encode(chunk));
        },
      });
    }
  };
}

export default undefined;
