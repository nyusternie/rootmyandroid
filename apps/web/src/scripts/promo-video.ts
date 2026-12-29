// src/scripts/promo-video.ts — the promo-video watch funnel (owner
// ruling 2026-12-29: analytics.ts deploys SITE-WIDE — the beacon-
// coverage decision that unblocked this build; the contract is pinned in
// the admin lane's handoff, docs/HANDOFF-2026-12-28-web-video-
// analytics.md, banked 5db228f in rootmyandroid-admin).
//
// THE CONTRACT (pinned — the admin dashboard's Videos card builds
// against exactly this):
//   video_play          — the `play` event, ONCE per page load per video
//   video_progress_25   — first timeupdate with currentTime/duration ≥ .25
//   video_progress_50   — … ≥ .50
//   video_progress_75   — … ≥ .75
//   video_complete      — the `ended` event, once
//   detail              — the data-rma-video attribute: `app` |
//                        `rootz` | `guardian-angel` (the promo id)
// Every milestone fires at most once per page load; pause/resume never
// refires play; a seek past several quarters fires each unfired
// quarter in order. Nothing else rides (no pause/mute/seek telemetry).
//
// The module ships site-wide (Base.astro, next to analytics.ts — the
// collector MUST be present for the events to live; on pages with no
// [data-rma-video] elements the wiring no-ops). window.rmaEvent is
// optional-chained: a blocked collector stays silent, never throws.

type Milestone = [name: string, threshold: number]

const QUARTERS: Milestone[] = [
  ['video_progress_25', 0.25],
  ['video_progress_50', 0.5],
  ['video_progress_75', 0.75],
]

// once-per-page-load state, keyed weakly on the element
const fired = new WeakMap<HTMLVideoElement, Set<string>>()
const wired = new WeakSet<HTMLVideoElement>()

function firedOnce(video: HTMLVideoElement, key: string): boolean {
  let keys = fired.get(video)
  if (!keys) {
    keys = new Set()
    fired.set(video, keys)
  }
  if (keys.has(key)) return false
  keys.add(key)
  return true
}

function report(video: HTMLVideoElement, name: string): void {
  window.rmaEvent?.(name, video.dataset.rmaVideo)
}

export function wirePromoVideos(root: ParentNode = document): void {
  root
    .querySelectorAll<HTMLVideoElement>('video[data-rma-video]')
    .forEach((video) => {
      if (wired.has(video)) return
      wired.add(video)

      video.addEventListener('play', () => {
        if (firedOnce(video, 'play')) report(video, 'video_play')
      })

      video.addEventListener('timeupdate', () => {
        const { currentTime, duration } = video
        if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0)
          return
        for (const [name, threshold] of QUARTERS) {
          if (currentTime / duration >= threshold && firedOnce(video, name))
            report(video, name)
        }
      })

      video.addEventListener('ended', () => {
        if (firedOnce(video, 'ended')) report(video, 'video_complete')
      })
    })
}

// Self-wire on load: the module ships site-wide via Base.astro; pages
// with no promo videos cost one empty querySelector.
wirePromoVideos()
