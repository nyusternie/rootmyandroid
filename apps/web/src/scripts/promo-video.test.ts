// @vitest-environment happy-dom
// src/scripts/promo-video.test.ts — the promo-video watch funnel, pinned
// to the admin lane's contract (docs/HANDOFF-2026-12-28-web-video-
// analytics.md, banked 5db228f): video_play once, the three quarter
// milestones once each in order, video_complete once — detail = the
// data-rma-video promo id, and a missing window.rmaEvent stays silent,
// never throws. The module self-wires at import; each test builds its
// fixture videos and calls the exported wirePromoVideos() (fresh
// elements per test → clean WeakMap once-flags without resetModules).
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { wirePromoVideos } from './promo-video'

type Call = [name: string, detail?: string]

let events: Call[] = []

beforeEach(() => {
  document.body.innerHTML = ''
  events = []
  window.rmaEvent = (name: string, detail?: string | Record<string, unknown>) => {
    events.push([name, typeof detail === 'string' ? detail : undefined])
  }
})

afterEach(() => {
  delete window.rmaEvent
})

function fixture(promo: string): HTMLVideoElement {
  const video = document.createElement('video')
  video.dataset.rmaVideo = promo
  document.body.appendChild(video)
  wirePromoVideos()
  return video
}

function tick(video: HTMLVideoElement, currentTime: number, duration: number) {
  // happy-dom's media properties are getter-only — define fresh
  // writable instances per call.
  Object.defineProperty(video, 'currentTime', {
    value: currentTime,
    writable: true,
    configurable: true,
  })
  Object.defineProperty(video, 'duration', {
    value: duration,
    writable: true,
    configurable: true,
  })
  video.dispatchEvent(new Event('timeupdate'))
}

describe('the pinned 5-event watch contract', () => {
  it('fires video_play once with the promo id as detail', () => {
    const video = fixture('app')
    video.dispatchEvent(new Event('play'))
    video.dispatchEvent(new Event('play'))
    expect(events).toEqual([['video_play', 'app']])
  })

  it('pause/resume never refires play', () => {
    const video = fixture('rootz')
    video.dispatchEvent(new Event('play'))
    video.dispatchEvent(new Event('pause'))
    video.dispatchEvent(new Event('play'))
    expect(events).toEqual([['video_play', 'rootz']])
  })

  it('fires each quarter milestone once, in order', () => {
    const video = fixture('guardian-angel')
    tick(video, 30, 100)
    tick(video, 60, 100)
    tick(video, 60, 100) // no refire at the same point
    tick(video, 80, 100)
    tick(video, 95, 100)
    expect(events).toEqual([
      ['video_progress_25', 'guardian-angel'],
      ['video_progress_50', 'guardian-angel'],
      ['video_progress_75', 'guardian-angel'],
    ])
  })

  it('a seek past several quarters fires each unfired quarter in order', () => {
    const video = fixture('app')
    tick(video, 90, 100)
    expect(events.map((e) => e[0])).toEqual([
      'video_progress_25',
      'video_progress_50',
      'video_progress_75',
    ])
  })

  it('fires video_complete once on ended', () => {
    const video = fixture('app')
    video.dispatchEvent(new Event('ended'))
    video.dispatchEvent(new Event('ended'))
    expect(events).toEqual([['video_complete', 'app']])
  })

  it('timeupdate before metadata (NaN duration) stays silent', () => {
    const video = fixture('app')
    tick(video, 30, NaN)
    expect(events).toEqual([])
  })

  it('two videos keep independent once-flags and details', () => {
    const a = fixture('app')
    const b = fixture('rootz')
    a.dispatchEvent(new Event('play'))
    b.dispatchEvent(new Event('play'))
    tick(a, 30, 100)
    tick(b, 60, 100)
    expect(events).toEqual([
      ['video_play', 'app'],
      ['video_play', 'rootz'],
      ['video_progress_25', 'app'],
      ['video_progress_25', 'rootz'],
      ['video_progress_50', 'rootz'],
    ])
  })

  it('a blocked collector (no window.rmaEvent) never throws', () => {
    delete window.rmaEvent
    const video = fixture('app')
    expect(() => {
      video.dispatchEvent(new Event('play'))
      tick(video, 50, 100)
      video.dispatchEvent(new Event('ended'))
    }).not.toThrow()
    expect(events).toEqual([])
  })

  it('ignores videos without the data-rma-video attribute', () => {
    const plain = document.createElement('video')
    document.body.appendChild(plain)
    wirePromoVideos()
    plain.dispatchEvent(new Event('play'))
    expect(events).toEqual([])
  })
})
