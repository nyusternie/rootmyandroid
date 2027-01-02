/**
 * apps/android/__tests__/rootz-setup.test.ts — the setup-gauge pure
 * helpers (owner order 2027-01-01: gauges for the setup steps).
 *
 * @format
 */

import { gaugePct, phaseIndex, setupPhaseKey } from '../rootz-setup';

describe('phaseIndex', () => {
  it('orders the setup phases', () => {
    expect(phaseIndex('idle')).toBe(0);
    expect(phaseIndex('download-binary')).toBe(1);
    expect(phaseIndex('extract')).toBe(2);
    expect(phaseIndex('download-model')).toBe(3);
    expect(phaseIndex('push')).toBe(4);
    expect(phaseIndex('done')).toBe(5);
    expect(phaseIndex('bogus')).toBe(0);
  });
});

describe('gaugePct', () => {
  it('fills completed phases to 100 and leaves future ones at 0', () => {
    expect(gaugePct('download-model', 40, 'download-binary')).toBe(100);
    expect(gaugePct('download-model', 40, 'extract')).toBe(100);
    expect(gaugePct('download-model', 40, 'download-model')).toBe(40);
    expect(gaugePct('download-model', 40, 'push')).toBe(0);
    expect(gaugePct('done', 100, 'push')).toBe(100);
  });
  it('clamps and handles error/idle', () => {
    expect(gaugePct('push', 150, 'push')).toBe(100);
    expect(gaugePct('push', -5, 'push')).toBe(0);
    expect(gaugePct('error', 50, 'push')).toBe(0);
    expect(gaugePct('idle', 0, 'download-binary')).toBe(0);
  });
});

describe('setupPhaseKey', () => {
  it('maps every phase to its i18n key', () => {
    expect(setupPhaseKey('download-binary')).toBe('setup_phase_download_binary');
    expect(setupPhaseKey('extract')).toBe('setup_phase_extract');
    expect(setupPhaseKey('download-model')).toBe('setup_phase_download_model');
    expect(setupPhaseKey('push')).toBe('setup_phase_push');
    expect(setupPhaseKey('done')).toBe('setup_phase_done');
    expect(setupPhaseKey('error')).toBe('setup_phase_error');
    expect(setupPhaseKey('idle')).toBe('setup_phase_idle');
  });
});
