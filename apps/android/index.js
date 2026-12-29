/**
 * @format
 */

// Hermes ships no WHATWG stream globals, and the entire @yume-chan ADB
// stack WRAPS THE GLOBALS (packages/stream-extra/esm/stream.js:
// `const { ReadableStream } = globalThis` then reads `.from` on it — the
// 2026-12-29 launch crash, "TypeError: Cannot read property 'from' of
// undefined"). Node ships the globals (why jest was green); browsers ship
// them (why the web scanner works); Hermes does not — this side-effect
// import installs ReadableStream/WritableStream/TransformStream (with
// `.from` and the async iterator) BEFORE any module of the ADB chain can
// evaluate. MUST stay the first import of the entry file.
import 'web-streams-polyfill/polyfill';

// Hermes ships no WHATWG encoding STREAMS either — the same class one
// layer up: stream-extra/esm/encoding.js re-exports
// `Global.TextDecoderStream`/`Global.TextEncoderStream`, so the identity
// read's `.pipeThrough(new TextDecoderStream())` threw "undefined cannot
// be used as a constructor" AFTER a fully successful auth + shell (the
// 2026-12-29 post-auth crash: CNXN → token → 12ms native sign → pubkey →
// Allow → 27KB of getprop data → constructor crash). Node + browsers ship
// these (jest/web green); Hermes does not. Built on the TextDecoder/
// TextEncoder Hermes DOES ship. MUST stay directly under the streams
// polyfill — these classes extend TransformStream.
import './polyfill-encoding-streams';

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
