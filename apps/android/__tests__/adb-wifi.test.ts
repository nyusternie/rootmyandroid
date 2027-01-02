/**
 * apps/android/__tests__/adb-wifi.test.ts — the pure wireless-ADB
 * helpers (owner order 2027-01-01: the local agent setup must work
 * BEFORE users root).
 *
 * @format
 */

import {
  isPairCode,
  llamaStartCommand,
  parseEndpoint,
  setupPhaseLabel,
  LLAMA_DIR,
} from '../adb-wifi';

describe('parseEndpoint', () => {
  it('parses host:port', () => {
    expect(parseEndpoint('127.0.0.1:5555')).toEqual({ host: '127.0.0.1', port: 5555 });
    expect(parseEndpoint('192.168.1.20:37000')).toEqual({ host: '192.168.1.20', port: 37000 });
  });
  it('returns null on malformed input', () => {
    expect(parseEndpoint(null)).toBeNull();
    expect(parseEndpoint('')).toBeNull();
    expect(parseEndpoint('nope')).toBeNull();
    expect(parseEndpoint('host:')).toBeNull();
    expect(parseEndpoint('host:0')).toBeNull();
    expect(parseEndpoint('host:99999')).toBeNull();
    expect(parseEndpoint('host:abc')).toBeNull();
  });
});

describe('isPairCode', () => {
  it('accepts exactly six digits', () => {
    expect(isPairCode('123456')).toBe(true);
    expect(isPairCode(' 123456 ')).toBe(true);
    expect(isPairCode('12345')).toBe(false);
    expect(isPairCode('1234567')).toBe(false);
    expect(isPairCode('12a456')).toBe(false);
    expect(isPairCode(null)).toBe(false);
  });
});

describe('llamaStartCommand', () => {
  it('sets LD_LIBRARY_PATH (the 7 KB wrapper needs its libs) and the model path', () => {
    const cmd = llamaStartCommand();
    expect(cmd).toContain(`cd ${LLAMA_DIR}`);
    expect(cmd).toContain(`LD_LIBRARY_PATH=${LLAMA_DIR}`);
    expect(cmd).toContain('./llama-server');
    expect(cmd).toContain('-m ./Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf');
    expect(llamaStartCommand('/sdcard/Android/data/com.rootmyandroid/files/llama/m.gguf')).toContain(
      '-m /sdcard/Android/data/com.rootmyandroid/files/llama/m.gguf',
    );
    expect(cmd).toContain('--host 127.0.0.1 --port 8399');
  });
});

describe('setupPhaseLabel', () => {
  it('labels every phase', () => {
    expect(setupPhaseLabel('download-binary')).toContain('llama-server');
    expect(setupPhaseLabel('download-model')).toContain('model');
    expect(setupPhaseLabel('push')).toContain('/data/local/tmp/llama');
    expect(setupPhaseLabel('done')).toBe('Installed');
    expect(setupPhaseLabel('error')).toBe('Setup failed');
    expect(setupPhaseLabel('weird')).toBe('weird');
  });
});
