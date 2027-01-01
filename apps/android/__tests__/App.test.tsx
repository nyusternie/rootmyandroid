/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { launchTabFromPref } from '../shared';

// Renders the whole App tree (navigation + every screen module), so the
// default 5000 ms jest timeout is not enough on a loaded CI box: measured
// 18.4 s on blackhost 2026-11-21 (run 44944675442) and the build failed on
// it. 30 s keeps the assertion identical and removes the load-dependent
// flake — the same commit passed the same step on an idle runner.
test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
}, 30000);

test('launchTabFromPref: a known last tab restores, anything else falls back to Scan', () => {
  expect(launchTabFromPref('concierge')).toBe('concierge');
  expect(launchTabFromPref('device')).toBe('device');
  expect(launchTabFromPref('apps')).toBe('apps');
  expect(launchTabFromPref('explore')).toBe('explore');
  expect(launchTabFromPref('scan')).toBe('scan');
  expect(launchTabFromPref(null)).toBe('scan');
  expect(launchTabFromPref(undefined)).toBe('scan');
  expect(launchTabFromPref('')).toBe('scan');
  expect(launchTabFromPref('bogus')).toBe('scan');
});
