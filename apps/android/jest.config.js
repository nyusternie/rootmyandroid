module.exports = {
  preset: '@react-native/jest-preset',
  // App.tsx imports ./global.css (NativeWind); jest can't parse css.
  // lottie-react-native is native-backed; tests only need a null stub.
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest-css-stub.js',
    'lottie-react-native$': '<rootDir>/jest-lottie-stub.js',
    'pushy-react-native$': '<rootDir>/jest-pushy-stub.js',
  },
  // jsxImportSource: 'nativewind' pulls react-native-css-interop into the
  // JSX runtime; it ships raw JSX (doctor.native.js) and must be transformed.
  // @yume-chan ships ESM-only (main: esm/index.js — verified against the
  // installed package.json files); babel must transform it for jest the
  // same way metro already does for the app bundle. @stablelib ships ESM
  // (type: module) too — the Terminal's crypto (e2e.ts / relay-client.ts).
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|nativewind|react-native-css-interop|@yume-chan|@stablelib)/)',
  ],
};
