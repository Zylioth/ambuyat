import { ONLINE } from './board.ts'
import { store } from './text.ts'

/** Adds one to today's visitor total, at most once a day per phone. Sends no name, id or address of any kind. */
export function countVisit() {
  const url = new URL(location.href), tag = url.searchParams.get('from')
  if (tag !== null) { url.searchParams.delete('from'); history.replaceState(history.state, '', url) }
  const day = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10), last = store.get('visit.day')
  if (!ONLINE || last === day) return
  let from = tag ?? ''
  if (!from && document.referrer) from = new URL(document.referrer).host
  fetch('/api/visit', { method: 'POST', body: JSON.stringify({ from: from.slice(0, 100), first: !last }), headers: { 'content-type': 'application/json' }, keepalive: true })
    .then((r) => { if (r.ok) store.set('visit.day', day) }, () => { /* No internet, so there is nothing to count. */ })
}
