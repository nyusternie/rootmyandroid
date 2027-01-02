<script setup>
// apps/smarthub/src/App.vue — the SmartHub splash + the session connect.
// Default view: the centered "COMING SOON" in Orbitron. The CONNECT button
// (top-right) opens a connect challenge and shows its QR code; the Root My
// Android app's scanner claims it; the page receives the session token and
// shows the masked account number + the synced-devices list. Sessions are
// the auth — never account numbers.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { qrSvg } from './qr.js'
import { SESSION_STORE, fetchMe, logout, openConnect, pollConnect } from './sessions.js'

const POLL_MS = 2000

const token = ref('')
const account = ref(null)
const devices = ref([])
const view = ref('splash') // splash | connect | connected
const error = ref('')
const busy = ref(false)
const challenge = ref(null) // { id, qr, svg }
let pollTimer = null

const masked = computed(() => account.value?.masked || '')

function stopPolling() {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
}

function saveToken(next) {
  token.value = next
  try {
    if (next) localStorage.setItem(SESSION_STORE, next)
    else localStorage.removeItem(SESSION_STORE)
  } catch {
    // storage unavailable — the in-memory session still works for this page
  }
}

async function applySession(sessionToken, data) {
  saveToken(sessionToken)
  account.value = data.account || null
  devices.value = Array.isArray(data.devices) ? data.devices : []
  view.value = 'connected'
  error.value = ''
  stopPolling()
  challenge.value = null
}

async function restore() {
  let stored = ''
  try {
    stored = localStorage.getItem(SESSION_STORE) || ''
  } catch {
    stored = ''
  }
  if (!stored) return
  const res = await fetchMe(stored)
  if (res.ok && res.data?.ok) {
    await applySession(stored, res.data)
  } else {
    saveToken('')
  }
}

async function startConnect() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  stopPolling()
  const res = await openConnect()
  busy.value = false
  if (!res.ok || !res.data?.ok) {
    error.value =
      res.error === 'network' ? 'Network error — try again.' : 'Could not open a connect challenge.'
    return
  }
  const data = res.data
  challenge.value = {
    id: data.challenge_id,
    qr: data.qr,
    svg: qrSvg(data.qr),
  }
  view.value = 'connect'
  schedulePoll()
}

function schedulePoll() {
  stopPolling()
  pollTimer = setTimeout(poll, POLL_MS)
}

async function poll() {
  const id = challenge.value?.id
  if (!id) return
  const res = await pollConnect(id)
  if (view.value !== 'connect' || challenge.value?.id !== id) return
  if (!res.ok) {
    error.value = 'Network error — retrying…'
    schedulePoll()
    return
  }
  const data = res.data
  if (data.status === 'pending') {
    schedulePoll()
    return
  }
  if (data.status === 'expired') {
    stopPolling()
    error.value = 'The code expired. Open a fresh one.'
    challenge.value = null
    view.value = 'splash'
    return
  }
  if (data.status === 'claimed') {
    if (data.session_token) {
      await applySession(data.session_token, data)
    } else {
      stopPolling()
      error.value = 'This code was already used. Open a fresh one.'
      challenge.value = null
      view.value = 'splash'
    }
  }
}

function closeConnect() {
  stopPolling()
  challenge.value = null
  view.value = 'splash'
  error.value = ''
}

async function disconnect() {
  if (token.value) await logout(token.value)
  saveToken('')
  account.value = null
  devices.value = []
  view.value = 'splash'
  error.value = ''
}

onMounted(async () => {
  // A QR opened from the phone's camera lands on /connect?c=<challenge> —
  // resume polling that challenge.
  const c = new URLSearchParams(location.search).get('c')
  if (c && /^[A-Za-z0-9_-]{43}$/.test(c)) {
    challenge.value = { id: c, qr: '', svg: '' }
    view.value = 'connect'
    schedulePoll()
    return
  }
  await restore()
})

onBeforeUnmount(stopPolling)
</script>

<template>
  <main
    class="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-void px-6 py-16 text-center text-white"
  >
    <!-- ambient backdrop: two neon glows + a faint cyan grid -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-0">
      <div
        class="absolute -top-48 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-cyber-cyan/20 blur-[130px] motion-safe:animate-pulse"
      ></div>
      <div
        class="absolute -bottom-56 left-1/4 h-[30rem] w-[30rem] rounded-full bg-cyber-magenta/20 blur-[130px] motion-safe:animate-pulse [animation-delay:2s]"
      ></div>
      <div
        class="absolute inset-0 bg-[linear-gradient(rgba(0,240,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,240,255,0.05)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      ></div>
    </div>

    <!-- the top-right CONNECT (or DISCONNECT once authenticated) -->
    <div class="absolute top-5 right-5 z-10 sm:top-7 sm:right-7">
      <button
        v-if="view !== 'connected'"
        type="button"
        :disabled="busy"
        class="cursor-pointer border border-cyber-cyan/70 bg-void/60 px-5 py-3 font-display text-[0.65rem] font-bold tracking-[0.3em] text-cyber-cyan uppercase transition-colors hover:bg-cyber-cyan hover:text-void disabled:cursor-wait disabled:opacity-50 sm:text-xs"
        @click="startConnect"
      >
        Connect
      </button>
      <button
        v-else
        type="button"
        class="cursor-pointer border border-white/25 bg-void/60 px-5 py-3 font-display text-[0.65rem] font-bold tracking-[0.3em] text-white/70 uppercase transition-colors hover:border-white/60 hover:text-white sm:text-xs"
        @click="disconnect"
      >
        Disconnect
      </button>
    </div>

    <!-- the splash: the centered COMING SOON -->
    <div v-if="view === 'splash'" class="relative flex max-w-5xl flex-col items-center gap-8">
      <p
        class="font-display text-[0.65rem] font-bold tracking-[0.55em] text-cyber-cyan uppercase sm:text-xs"
      >
        Root My Android
      </p>

      <h1
        class="bg-linear-to-r from-cyber-cyan via-white to-cyber-magenta bg-clip-text font-display text-[clamp(3.25rem,14vw,11rem)] leading-[0.95] font-black tracking-tight text-transparent uppercase drop-shadow-[0_0_35px_rgba(0,240,255,0.35)]"
      >
        Coming Soon
      </h1>

      <p class="max-w-md text-pretty text-base text-white/70 sm:text-lg">
        SmartHub is being built. Check back soon.
      </p>

      <a
        href="https://rootmyandroid.com"
        class="font-display text-xs font-bold tracking-[0.3em] text-cyber-yellow uppercase underline decoration-cyber-yellow/40 underline-offset-8 transition-colors hover:text-white hover:decoration-white"
      >
        rootmyandroid.com
      </a>

      <p v-if="error" class="text-sm text-cyber-magenta">{{ error }}</p>
    </div>

    <!-- the connect view: the QR code -->
    <div v-else-if="view === 'connect'" class="relative flex flex-col items-center gap-6">
      <p
        class="font-display text-[0.65rem] font-bold tracking-[0.55em] text-cyber-cyan uppercase sm:text-xs"
      >
        Connect SmartHub
      </p>

      <div
        v-if="challenge?.svg"
        class="rounded-2xl bg-white p-4 shadow-[0_0_60px_rgba(0,240,255,0.25)] [&_svg]:block [&_svg]:h-auto [&_svg]:w-[min(70vw,18rem)]"
        v-html="challenge.svg"
      ></div>

      <h2 class="font-display text-2xl font-black tracking-tight text-white uppercase sm:text-3xl">
        Scan with the Root My Android app
      </h2>

      <p class="max-w-sm text-pretty text-sm text-white/70 sm:text-base">
        Open the app's scanner and point it at the code — you'll be signed in here.
      </p>

      <p class="font-mono text-xs tracking-[0.2em] text-white/50 uppercase">
        Waiting for your phone…
      </p>

      <button
        type="button"
        class="cursor-pointer font-display text-[0.65rem] font-bold tracking-[0.3em] text-cyber-yellow uppercase underline decoration-cyber-yellow/40 underline-offset-8 hover:text-white"
        @click="closeConnect"
      >
        Cancel
      </button>

      <p v-if="error" class="text-sm text-cyber-magenta">{{ error }}</p>
    </div>

    <!-- the authenticated view: the masked account + the synced devices -->
    <div v-else class="relative flex w-full max-w-2xl flex-col items-center gap-8">
      <p
        class="font-display text-[0.65rem] font-bold tracking-[0.55em] text-cyber-cyan uppercase sm:text-xs"
      >
        SmartHub — Connected
      </p>

      <div class="flex flex-col items-center gap-3">
        <p class="font-mono text-[0.65rem] tracking-[0.3em] text-white/50 uppercase">Account</p>
        <p
          class="font-display text-3xl font-black tracking-tight text-white sm:text-5xl"
          data-testid="masked-account"
        >
          {{ masked }}
        </p>
      </div>

      <div class="w-full">
        <p class="font-mono text-[0.65rem] tracking-[0.3em] text-white/50 uppercase">
          Synced devices
        </p>
        <ul v-if="devices.length" class="mt-3 flex flex-col gap-2">
          <li
            v-for="d in devices"
            :key="d.id"
            class="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left"
          >
            <span class="truncate font-medium text-white">{{ d.name }}</span>
            <span class="shrink-0 font-mono text-[0.65rem] tracking-widest text-cyber-cyan/80 uppercase">
              {{ (d.sources || []).join(' · ') }}
            </span>
          </li>
        </ul>
        <p v-else class="mt-3 text-sm text-white/50">No synced devices yet.</p>
      </div>
    </div>
  </main>
</template>
