/**
 * apps/android/images.d.ts — RN asset imports resolve to numeric module ids
 * (the PNG background strips added 2026-12-27; the first raster assets in
 * the app). @format
 */

declare module '*.png' {
  const value: number;
  export default value;
}
