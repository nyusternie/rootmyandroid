// apps/web/src/scripts/guides-index.ts — the /guides searchable index
// (owner ruling 2026-12-22: "https://rootmyandroid.com/guides should be
// a searchable index of ALL guides"). The page ships the COMPLETE static
// list — crawlable, readable, zero-JS-fallback intact — and this module
// is a progressive-enhancement filter on top: typing hides the cards
// that do not match (title + description, case-insensitive) and shows
// an honest "no matches" line. The page is therefore the owner-
// sanctioned JS exception on /guides (recorded in AGENTS): without JS
// the full index renders unfiltered.
//
// Pure helper (fixture-tested in guides-index.test.ts): the matcher.
export function matchesCard(haystack: string, needle: string): boolean {
  if (needle === '') return true
  return haystack.includes(needle.toLowerCase())
}

export function initGuidesIndex(doc: Document = document): void {
  const input = doc.getElementById('guide-search') as HTMLInputElement | null
  const grid = doc.getElementById('guide-grid')
  const empty = doc.getElementById('guide-empty')
  const count = doc.getElementById('guide-count')
  if (input === null || grid === null) return

  const cards = Array.from(grid.querySelectorAll<HTMLAnchorElement>('[data-search]'))
  const total = cards.length

  const apply = () => {
    const needle = input.value.trim().toLowerCase()
    let shown = 0
    for (const card of cards) {
      const hit = matchesCard(card.dataset.search ?? '', needle)
      card.hidden = !hit
      if (hit) shown += 1
    }
    if (empty !== null) empty.hidden = shown !== 0
    if (count !== null) {
      count.textContent =
        shown === total
          ? `${total} ${total === 1 ? 'guide' : 'guides'}`
          : `${shown} of ${total} ${total === 1 ? 'guide' : 'guides'}`
    }
  }

  input.addEventListener('input', apply)
}

initGuidesIndex()
