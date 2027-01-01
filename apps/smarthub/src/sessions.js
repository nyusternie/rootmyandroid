// apps/smarthub/src/sessions.js — the SmartHub sessions client: the connect
// challenge, the poll, the session validation (x-session-token), logout.
// SmartHub authenticates with SESSIONS, never account numbers: the page
// opens a challenge, the Root My Android app's scanner claims it, and the
// page receives the session token once from the claimed poll.

export const API_BASE = 'https://rootmyandroid.com/v1'
export const SESSION_STORE = 'rma.smarthub.session'

export async function api(path, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (token) headers['x-session-token'] = token
  let res
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    return { ok: false, status: 0, error: 'network', data: null }
  }
  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }
  if (!res.ok) {
    return { ok: false, status: res.status, error: data?.error || `http_${res.status}`, data }
  }
  return { ok: true, status: res.status, data }
}

export function openConnect() {
  return api('/sessions/connect', { method: 'POST' })
}

export function pollConnect(challengeId) {
  return api(`/sessions/connect/${encodeURIComponent(challengeId)}`)
}

export function fetchMe(token) {
  return api('/sessions/me', { token })
}

export function logout(token) {
  return api('/sessions/logout', { method: 'POST', token })
}
