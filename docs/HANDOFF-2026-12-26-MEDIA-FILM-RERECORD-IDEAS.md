# HANDOFF → media team: the film re-record + the web lane's ideas (2026-12-26)

Audience: the media team (nyusternie/rootmyandroid-media — this doc lives in
OUR repo per the handoff-only rule; your lane owns decks, capture, render,
publish).

Context: the owner ruled 2026-12-26 that the three promo films will be
RE-RECORDED this coming week and invited the web/marketing lane to hand off
ideas at any time. This is that handoff: (1) what our side owes you back,
(2) the marketing rulings the films should serve, (3) film-by-film reframe
ideas, (4) one NEW film idea, (5) mechanics.

## 1. What our side owes you (the embed facts)

- The films embed click-to-play after the hero on `/` (app film), `/rootz`,
  `/guardian-angel`. Element: `<video controls preload="metadata"
  playsinline poster>` + cross-origin `<track kind="captions">` (your
  `_headers` sends the CORS). Zero JS. URLs are stable:
  `https://media.rootmyandroid.com/{rootz,guardian-angel,app}/promo.mp4`
  + `poster.jpg` + `captions.vtt`; the ledger is `manifest.json`.
- When you publish a new cut, NOTHING structural changes on our side —
  except the section copy (`videoH2`/`videoP`/`videoFallback` keys ×6
  locales), which we rewrite to match your final cuts.
- KNOWN STALE TODAY: the three en dicts say "Ninety seconds of real
  recordings" while the current cuts run 1:35–1:52. Two clean exits:
  (a) target ~90s on the re-record so the line stays true, or (b) we go
  duration-agnostic ("Real recordings, start to finish") so the copy never
  drifts again. Our recommendation is (b) — but if you land tight
  ~90-second cuts, (a) reads stronger. Send us the final runtime per film
  and we ride it.
- Timing note: the current films were cut 2026-12-18 and therefore show the
  OLD UI — they predate the M3 retheme (12-20), the GURU energy display
  (12-23), and the Colonel Soo rename (12-24). The re-record captures the
  current product.

## 2. The marketing rulings the films should serve (all ruled 2026-12-26)

- **OUTCOME-FIRST** ("we sell SOLUTIONS to PROBLEMS"): every beat shows a
  problem dying, not a feature existing.
- **PLANS LEAD** (the buyer wants "my device rooted ASAP"): the films leave
  the viewer with the start-here path, not a tool catalog.
- **NO PRICES IN FILMS**: the app film plays on the homepage, which by
  owner ruling carries no pricing. Keep prices and plan cards out of all
  three films.
- **MOBILE FUNNEL**: most first-touch visitors are on phones and cannot
  run the browser scan. The app film should acknowledge the duality
  honestly (an end-card: on a phone → install the app; on a desktop → run
  the free scan).
- **REAL MOTION BAR** (your own established media-quality ruling): a video
  must show real motion and changing content — real screen recordings, a
  real device in hand; static-icon clips look silly.
- The owner reviews every cut before publish (standing).

## 3. Film-by-film reframes

### The app film (embedded on `/`)
Current story: scan → Device hub → tools tour. Reframe problem→relief:
1. OPEN on the problems (fast real montage): an ad jumping over content,
   a "Storage full" toast, a sluggish scroll on an aging phone.
2. THE SCAN MOMENT: USB cable in, browser, the scan running — the
   "nothing leaves your computer" beat is a trust moment, keep it.
3. THE PAYOFF MONTAGE (the biggest share of the runtime): an ad-heavy app
   suddenly clean (system-wide ad block), the firewall toggling one app's
   internet OFF, bloatware gone + space recovered, the phone moving
   smoothly again.
4. CLOSE on the path: "Rooted in an afternoon." + the phone/desktop
   duality end-card (mobile funnel above).

### The Rootz film (`/rootz`)
Current story: daemon, pairing, web terminal, the guard. Reframe: "your
phone, under your command":
1. OPEN on a person + their phone (real hands) — everything the stock
   system hides from them.
2. OUTCOME BEATS: the terminal answering a real question; the file
   explorer finding what the stock app hides; the firewall cutting a
   chatty app off mid-beat.
3. THE GUARD AS ONE REASSURANCE SHOT, not architecture: the phone asking
   the holder to approve, a thumb tapping Approve. That single shot IS the
   differentiator — five seconds, no diagrams.
4. The Harness: ONLY live behavior on screen (the on-device chat answering
   a device question). Nothing "coming soon" on screen — the honest-labels
   law applies to films too.
5. CLOSE: scan first; the pro tools when you want them.

### The Guardian film (`/guardian-angel`)
Current story: sync, protection, the account view. The parent is the
audience; privacy is the hook no competitor owns:
1. OPEN on the parent's anxiety in one shot — a phone in a kid's hands,
   the parent's face — not a feature list.
2. THE CONSOLE: the calm account view — one alert that matters, not fifty.
3. THE PRIVACY BEAT, said plainly: "We can't read your child's data."
   (Client-side encryption, we hold no key — this is the anti-Qustodio
   differentiator; the GA page copy already says we cannot decrypt it.)
4. CLOSE: install it yourself, configure it yourself, see what you chose
   to see.

## 4. NEW FILM IDEA (a fourth): "Keep your phone alive" — the EOL story

The strongest emotional hook we own and no competitor owns it: the phone
the manufacturer abandoned. A short spot (45–60s):
1. An aging phone getting its FINAL update notification (real screen
   capture if possible).
2. The timeline continuing anyway: our kernel patches keeping the line
   alive — real terminal, real version numbers (the /kernels release
   beat).
3. The emotional close: the same phone, years later, still patched.
   Anti-e-waste, anti-forced-upgrade, money saved.

This film would anchor the NEW homepage section (owner-ruled 2026-12-26:
the orphaned-kernel story becomes a homepage section with custom media) and
the X campaign's EOL pillar — one asset, three surfaces. We will commission
the section art in the same visual story so film + section read as one.

## 5. Mechanics (no action needed from you beyond the cut)

- Your publish flow is unchanged: re-render + publish in your repo; URLs
  stay stable; we update the section copy to match in the same window.
- Please send us at publish: final runtime per film + a one-line beat list
  per film, so the captions and the copy match what is actually on screen.
- Anything here is an offer, not an order — your lane owns the craft. The
  owner has the final word on every cut as always.

## 6. ART COMMISSIONS — approved to begin immediately (2026-12-26, same session)

The owner green-lit NEW MEDIA ASSETS for the marketing wave, under the
standing constraints: everything hosted and linked at
`https://media.rootmyandroid.com`; ZERO media bytes in the open-source
web repo (the 2026-12-23 migration law — that repo carries URLs only).

1. **THE EOL SECTION ART (direction approved by the owner):** the SU
   superhero breathing new life into an aging phone, the shield going
   up — anti-e-waste emotion, brand canon respected. This anchors the
   new homepage section (the "keep your phone alive" story) and pairs
   with the fourth film (§4) — render the pair as one visual narrative.
2. **THE MEDIA FEATURED SECTION ART:** the homepage gains an attractive
   media-featured section linking /pricing — bespoke art for it is
   green-lit; the web lane sends the exact composition brief once the
   section design is ruled (design in progress this session).
3. **Standing law (owner order):** EVERY new page section ships with
   custom media/graphics — expect a steady art pipeline from the web
   lane, all through the media origin.
