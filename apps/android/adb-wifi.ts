// apps/android/adb-wifi.ts
/**
 * Wireless-ADB client (owner order 2027-01-01: the local agent's setup
 * must work BEFORE users root — no su). Wraps the native AdbWifiModule
 * (ported Rootz-app ADB stack: mDNS discovery + SPAKE2 pairing + ADB
 * shell/sync over TLS 1.3) and LlamaSetupModule (in-app llama-server +
 * model download).
 *
 * Pure helpers live here (jest-pinned in __tests__/adb-wifi.test.ts);
 * the native modules are undefined under jest — every call is
 * optional-chained by the callers.
 *
 * @format
 */

import { NativeModules } from 'react-native';

export type AdbWifiStatus = {
  paired: boolean;
  pairingEndpoint: string | null;
  connectEndpoint: string | null;
};

export type AdbWifiEndpoints = {
  pairingEndpoint: string | null;
  connectEndpoint: string | null;
};

export type LlamaInstallStatus = { connected: boolean; installed: boolean };

export const AdbWifiModule = NativeModules.AdbWifiModule as
  | {
      getStatus(): Promise<AdbWifiStatus>;
      startDiscovery(): Promise<boolean>;
      refreshDiscovery(): Promise<boolean>;
      getEndpoints(): Promise<AdbWifiEndpoints>;
      pair(code: string): Promise<{ guid: string }>;
      postPairingPrompt(): Promise<boolean>;
      connect(): Promise<string>;
      runShell(cmd: string): Promise<string>;
      pushFile(remotePath: string, localPath: string): Promise<string>;
      pushText(remotePath: string, content: string, mode: number): Promise<string>;
    }
  | undefined;

export const LlamaSetupModule = NativeModules.LlamaSetupModule as
  | {
      getInstallStatus(): Promise<LlamaInstallStatus>;
      getModelPath(): Promise<string>;
      install(): Promise<{ ok: boolean; files: number; modelPath: string }>;
    }
  | undefined;

/** The device's /data/local/tmp/llama layout (the same paths the rooted
 *  rootzd lane uses — one layout for both lanes). */
export const LLAMA_DIR = '/data/local/tmp/llama';
export const LLAMA_BIN_PATH = `${LLAMA_DIR}/llama-server`;
export const LLAMA_MODEL_PATH = `${LLAMA_DIR}/Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf`;
export const LLAMA_LOG_PATH = `${LLAMA_DIR}/llama-server.log`;

/**
 * The non-root llama-server start command (run over the wireless-ADB
 * shell, uid 2000): cd into the dir + LD_LIBRARY_PATH so the 7 KB
 * llama-server wrapper finds libllama-server-impl.so (the b13895
 * android-arm64 build ships shared libs — without LD_LIBRARY_PATH the
 * loader fails "library libllama-server-impl.so not found"; measured on
 * the Pixel 3 2027-01-01).
 */
export function llamaStartCommand(modelPath?: string): string {
  // The model lives in the app's external files dir (LlamaSetupModule
  // getModelPath) — the shell-run llama-server reads it from there.
  const model = String(modelPath ?? '').trim() || './Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf';
  return (
    `cd ${LLAMA_DIR} && LD_LIBRARY_PATH=${LLAMA_DIR} nohup taskset ff ./llama-server ` +
    `-m ${model} -t 8 -c 4096 ` +
    `--host 127.0.0.1 --port 8399 >${LLAMA_LOG_PATH} 2>&1 </dev/null &`
  );
}

/** Parse a "host:port" endpoint string; null on anything malformed. */
export function parseEndpoint(raw: string | null | undefined): { host: string; port: number } | null {
  const value = String(raw ?? '').trim();
  if (!value) return null;
  const idx = value.lastIndexOf(':');
  if (idx <= 0 || idx === value.length - 1) return null;
  const host = value.slice(0, idx);
  const port = Number(value.slice(idx + 1));
  if (!Number.isInteger(port) || port <= 0 || port > 65535) return null;
  return { host, port };
}

/** The 6-digit pairing code the user reads off Android's "Pair device
 *  with pairing code" dialog. */
export function isPairCode(raw: string | null | undefined): boolean {
  const v = String(raw ?? '').trim();
  return /^\d{6}$/.test(v);
}

/** Human progress label for a llamaSetupProgress event phase. */
export function setupPhaseLabel(phase: string): string {
  switch (phase) {
    case 'download-binary':
      return 'Downloading llama-server';
    case 'extract':
      return 'Extracting llama-server';
    case 'download-model':
      return 'Downloading the model';
    case 'push':
      return 'Installing to /data/local/tmp/llama';
    case 'done':
      return 'Installed';
    case 'error':
      return 'Setup failed';
    default:
      return phase;
  }
}
