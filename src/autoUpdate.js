// Pick up new versions by itself. Safari (and the Home Screen app) can keep a
// page in memory for days, still running the old code. Whenever the app comes
// back to the screen, look at the live index.html: if it points to a newer
// build, reload.
const SCRIPT_RE = /<script type="module"[^>]*src="([^"]+)"/

export function startAutoUpdate() {
  const current = document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src')
  if (!current) return // dev server: nothing to compare
  let lastCheck = 0

  async function check() {
    if (Date.now() - lastCheck < 30_000) return
    lastCheck = Date.now()
    try {
      const html = await fetch('/', { cache: 'no-store' }).then((r) => r.text())
      const latest = html.match(SCRIPT_RE)?.[1]
      if (latest && latest !== current) window.location.reload()
    } catch {
      // Offline: try again next time.
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) check() // restored from Safari's back/forward memory
  })
  window.addEventListener('focus', check)
  check()
}
