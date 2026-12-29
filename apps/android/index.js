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

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
