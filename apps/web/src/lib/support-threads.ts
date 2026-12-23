// src/lib/support-threads.ts — the visitor's LOCAL conversation registry
// (owner ruling 2026-12-22: users with Resident-Guru access keep MULTIPLE
// conversations, with an easy switch between them). Each record is
// {id, token, title, lastTs} — the SAME per-conversation bearer the
// single-session model used; nothing here is account-keyed (the account
// number is never a list credential — the secure-sync lesson). The
// registry is browser-local; cross-device porting of any ONE thread stays
// the A0 resume code (id ++ token, 96-hex). Pure logic only; storage is
// injected so jest drives every branch without the DOM.

export interface SupportThreadMeta {
  id: string
  token: string
  title: string
  lastTs: number // unix seconds of the last known activity
}

export const THREADS_KEY = 'rma-support-threads'
export const THREAD_TITLE_MAX = 48

export interface StringStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

// A conversation's list title is its first message — collapsed to one
// line and trimmed; the empty case names itself honestly.
export function deriveThreadTitle(firstBody: string): string {
  const collapsed = firstBody.replace(/\s+/g, ' ').trim()
  if (!collapsed) return 'New conversation'
  return collapsed.length > THREAD_TITLE_MAX
    ? `${collapsed.slice(0, THREAD_TITLE_MAX - 1)}…`
    : collapsed
}

// Corrupted or absent storage degrades to an empty registry — threads
// re-add themselves on use; a bad record never poisons the rest.
export function loadThreads(storage: StringStorage): SupportThreadMeta[] {
  try {
    const raw = storage.getItem(THREADS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const out: SupportThreadMeta[] = []
    for (const item of parsed) {
      if (
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.token === 'string' &&
        typeof item.title === 'string' &&
        typeof item.lastTs === 'number'
      ) {
        out.push(item)
      }
    }
    return out
  } catch {
    return []
  }
}

export function saveThreads(storage: StringStorage, threads: SupportThreadMeta[]): void {
  storage.setItem(THREADS_KEY, JSON.stringify(threads))
}

// Add-or-refresh by id, most-recent activity first — a resumed or
// re-created thread moves to the head of the switcher.
export function upsertThread(
  threads: SupportThreadMeta[],
  meta: SupportThreadMeta,
): SupportThreadMeta[] {
  const rest = threads.filter((t) => t.id !== meta.id)
  return [meta, ...rest]
}

export function removeThread(threads: SupportThreadMeta[], id: string): SupportThreadMeta[] {
  return threads.filter((t) => t.id !== id)
}

// The one-time bridge from the old single-session model: the pre-existing
// rma-support session becomes a registry row (title unknown to us — the
// old store never kept the first message). No duplicate when the id is
// already registered.
export function migrateSessionThread(
  threads: SupportThreadMeta[],
  session: { id: string; token: string },
  now: number,
): SupportThreadMeta[] {
  if (threads.some((t) => t.id === session.id)) return threads
  return [{ id: session.id, token: session.token, title: 'Previous conversation', lastTs: now }, ...threads]
}
