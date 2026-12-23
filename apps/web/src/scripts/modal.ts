// src/scripts/modal.ts — THE site-wide attention modal (owner orders
// 2026-12-23: "STANDARDIZE OUR MODAL MESSAGES — anything that MUST capture
// the user's attention (STOP, LOOK, ACT/DISMISS) takes the full focus via
// an overlay" + "attractive and modern UI modals — use an existing popular
// library"). Engine: a11y-dialog 8.1.5 (MIT, ~3 kB, the popular
// accessible-dialog library — focus trap, focus restore, Esc, backdrop
// click, ARIA wiring all handled by the lib). Look: the house M3 panel with
// a dimmed backdrop, a tone kicker (⚠ warn / ✓ ok), and animated rise/fade
// (@theme keyframes — pure CSS, restarts on each show). The labels + tone
// titles ride inert data-* attributes on <body> (Base.astro) so every
// locale renders its own strings; English fallbacks live here.
//
// Usage:
//   import { showModal } from './modal'
//   showModal({ body: 'Payment failed…' })                        // warn
//   showModal({ tone: 'ok', body: 'Credited!' })                  // success
//   showModal({ body: 'Erase it?', confirm: { label: 'Erase', act: () => … } })
import A11yDialog from 'a11y-dialog'

export type ModalTone = 'warn' | 'ok'

export interface ModalOptions {
  body: string
  tone?: ModalTone
  /** Optional context title; defaults to the tone title (Hold on / Confirmed). */
  title?: string
  /** Optional primary action button; the dismiss button always renders. */
  confirm?: { label: string; act: () => void }
}

let instance: A11yDialog | null = null
let root: HTMLElement | null = null
let bodyEl: HTMLElement | null = null
let titleEl: HTMLElement | null = null
let dismissEl: HTMLButtonElement | null = null
let confirmEl: HTMLButtonElement | null = null
let confirmAct: (() => void) | null = null

function attr(name: string, fallback: string): string {
  const v = document.body?.getAttribute(name)
  return v && v.trim() ? v : fallback
}

const ICONS: Record<ModalTone, string> = {
  warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17.2v.1"/></svg>',
  ok: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8 12.5l2.8 2.8L16.5 9"/></svg>',
}

function build(): A11yDialog {
  root = document.createElement('div')
  root.id = 'rma-modal'
  root.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 animate-modal-fade'
  root.setAttribute('aria-labelledby', 'rma-modal-title')
  root.innerHTML = `
    <div data-a11y-dialog-hide class="absolute inset-0 cursor-pointer"></div>
    <div role="document" class="panel relative w-full max-w-[26rem] p-[1.6rem] shadow-[0_24px_64px_rgba(0,0,0,0.55)] animate-modal-rise">
      <h2 id="rma-modal-title" class="m-0 mb-2 flex items-center gap-2 text-[1.15rem] font-bold text-warn"></h2>
      <p class="m-0 mb-5 text-[1rem] muted"></p>
      <div class="row justify-end gap-[0.6rem]">
        <button type="button" id="rma-modal-confirm" class="btn btn-primary" hidden></button>
        <button type="button" id="rma-modal-dismiss" data-a11y-dialog-hide class="btn"></button>
      </div>
    </div>`
  document.body.appendChild(root)
  bodyEl = root.querySelector('p')
  titleEl = root.querySelector('h2')
  dismissEl = root.querySelector<HTMLButtonElement>('#rma-modal-dismiss')
  confirmEl = root.querySelector<HTMLButtonElement>('#rma-modal-confirm')
  const dialog = new A11yDialog(root)
  // The confirm button: run the act, then hide. The dismiss button rides
  // data-a11y-dialog-hide (the lib closes it).
  confirmEl?.addEventListener('click', () => {
    const act = confirmAct
    confirmAct = null
    dialog.hide()
    act?.()
  })
  return dialog
}

export function showModal(opts: ModalOptions): void {
  const tone: ModalTone = opts.tone ?? 'warn'
  const dismissLabel = attr('data-modal-dismiss', 'Got it')
  const toneLabel = attr(tone === 'warn' ? 'data-modal-warn' : 'data-modal-ok', tone === 'warn' ? 'Hold on' : 'Confirmed')
  if (!instance || !root?.isConnected) instance = build()
  if (!instance || !bodyEl || !titleEl || !dismissEl || !confirmEl) return
  titleEl.className = `m-0 mb-2 flex items-center gap-2 text-[1.15rem] font-bold ${tone === 'warn' ? 'text-warn' : 'text-ok'}`
  titleEl.innerHTML = `${ICONS[tone]}<span></span>`
  titleEl.querySelector('span')!.textContent = opts.title ?? toneLabel
  bodyEl.textContent = opts.body
  dismissEl.textContent = dismissLabel
  if (opts.confirm) {
    confirmAct = opts.confirm.act
    confirmEl.textContent = opts.confirm.label
    confirmEl.hidden = false
  } else {
    confirmAct = null
    confirmEl.hidden = true
  }
  instance.show()
}

/** Close programmatically (flows that resolve on their own). */
export function closeModal(): void {
  instance?.hide()
}
