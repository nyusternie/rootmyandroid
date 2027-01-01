/**
 * apps/android/nav-history.ts — the back-navigation history (owner order
 * 2027-01-01: "i want the back button / back swipe to get BACK TO THE
 * LAST SCREEN — right now, it EXITS THE APPLICATION"). Pure helpers the
 * App.tsx hardwareBackPress handler drives: every tab / sub-screen change
 * records the screen being left; back pops the stack, then falls back to
 * the Scan hub, and only exits the app from the root.
 *
 * @format
 */

/** One navigable screen: the tab + the tab's sub-screen. */
export interface NavSnapshot {
  tab: string;
  deviceScreen: string;
}

/** The stack is capped (a long session never grows it without bound). */
export const NAV_HISTORY_MAX = 50;

export function sameNav(a: NavSnapshot, b: NavSnapshot): boolean {
  return a.tab === b.tab && a.deviceScreen === b.deviceScreen;
}

/** Record a navigation change: push the screen being left unless the
 *  change is a back-restore (restoring), the two snapshots are equal, or
 *  the top of the stack already is the screen being left (dupes collapse). */
export function recordNav(
  history: NavSnapshot[],
  prev: NavSnapshot,
  next: NavSnapshot,
  restoring: boolean,
): NavSnapshot[] {
  if (sameNav(prev, next)) return history;
  if (restoring) return history;
  const top = history[history.length - 1];
  if (top && sameNav(top, prev)) return history;
  const out = [...history, prev];
  if (out.length > NAV_HISTORY_MAX) out.shift();
  return out;
}

/** The next back target: the newest stack entry that is not the current
 *  screen, else the root when the current screen is not the root, else
 *  null (the app may exit — the caller returns false to the OS). */
export function popNav(
  history: NavSnapshot[],
  current: NavSnapshot,
  root: NavSnapshot,
): { target: NavSnapshot; history: NavSnapshot[] } | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const candidate = history[i];
    if (!sameNav(candidate, current)) {
      return { target: candidate, history: history.slice(0, i) };
    }
  }
  if (!sameNav(current, root)) return { target: root, history: [] };
  return null;
}
