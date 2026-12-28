// apps/android/babel.config.js
// The export-namespace-from plugin: the RN preset does not ship it, but
// the ADB protocol stack (@yume-chan/stream-extra) uses `export * as
// MaybeConsumable` — without the plugin both jest and the metro bundle
// fail on that one construct. Same version as the lockfile transitive.
module.exports = {
  presets: [
    ['module:@react-native/babel-preset', { jsxImportSource: 'nativewind' }],
    'nativewind/babel',
  ],
  plugins: ['@babel/plugin-transform-export-namespace-from'],
};
