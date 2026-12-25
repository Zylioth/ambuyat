import { points } from './rules.ts'
import { store, t, type DishId } from './text.ts'

type Row = { place: number; score: number; name: string; me: boolean }
type Waiting = { run: string; quality: number; seconds: number }
class Refused extends Error {}

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const DISHES: DishId[] = ['ambuyat', 'wajid', 'panggang', 'penyaram']
/** The one-page test version has no score service to talk to. */
export const ONLINE = !import.meta.env.VITE_EMBED

async function call<T>(path: string, body?: object): Promise<T> {
  const key = store.get('board.key') ?? ''
  const res = await fetch(`/api/${path}`, {
    signal: AbortSignal.timeout(9000),
    ...(body ? { method: 'POST', body: JSON.stringify({ key, ...body }), headers: { 'content-type': 'application/json' } } : { headers: { 'x-key': key } }),
  })
  const got = await res.json()
  // A busy or broken server is worth another try later. Any other refusal is final.
  if (!res.ok) throw res.status === 429 || res.status >= 500 ? new Error(got.error) : new Refused(got.error)
  return got
}

const joined = () => !!store.get('board.key')
/** Best scores not sent yet, because the player has no nickname or no internet. */
const waiting = {
  get(id: DishId): Waiting | undefined { try { return JSON.parse(store.get(`${id}.waiting`)!) ?? undefined } catch { return undefined } },
  set(id: DishId, w: Waiting) { store.set(`${id}.waiting`, JSON.stringify(w)) },
  drop(id: DishId) { store.remove(`${id}.waiting`) },
}

let run: Promise<string | undefined> | undefined
/** Tells the server that cooking has started, so it can check the time later. Without internet the game carries on unranked. */
export function startRun(dish: DishId) {
  run = ONLINE ? call<{ run: string }>('run', { dish }).then((r) => r.run, () => undefined) : undefined
}

async function send(id: DishId): Promise<number | undefined> {
  const w = waiting.get(id)
  if (!w || !joined()) return
  try {
    const { place } = await call<{ place?: number }>('score', w)
    waiting.drop(id)
    return place
  } catch (e) {
    if (!(e instanceof Refused)) return
    if (e.message === 'player') store.remove('board.key'); else waiting.drop(id)
  }
}

/** Sends a finished dish. Returns the player's place this week, if they are on the board. */
export async function finishRun(id: DishId, quality: number, seconds: number) {
  const mine = await run
  run = undefined
  if (!mine) return
  const old = waiting.get(id), worth = (w: Waiting) => points(id, w.quality, w.seconds), now = { run: mine, quality, seconds }
  if (!old || worth(now) > worth(old)) waiting.set(id, now)
  return send(id)
}

export function setUpBoard() {
  const dialog = $<HTMLDialogElement>('board'), form = $<HTMLFormElement>('nameForm'), input = $<HTMLInputElement>('nickname')
  let dish: DishId | 'all' = 'all', when: 'week' | 'ever' = 'week', asked = 0, naming = false
  const say = (text: string) => { $('boardNote').textContent = text; $('boardNote').hidden = !text }

  function label() {
    const s = t()
    for (const b of dialog.querySelectorAll<HTMLElement>('[data-dish]')) {
      const id = b.dataset.dish as DishId | 'all'
      b.textContent = id === 'all' ? s.ui.overall : s.board[id]
      b.setAttribute('aria-pressed', String(id === dish))
    }
    for (const b of dialog.querySelectorAll<HTMLElement>('[data-when]')) b.setAttribute('aria-pressed', String(b.dataset.when === when))
    const named = joined() && !naming
    $('joinNote').hidden = joined()
    form.hidden = named
    $('player').hidden = !named
    $('player').querySelector('b')!.textContent = store.get('board.name') ?? ''
    $('join').textContent = joined() ? s.ui.save : s.ui.join
    $('nameFault').hidden = true
  }

  async function load() {
    const mine = ++asked, list = $('rows')
    list.replaceChildren(); say(t().ui.loading)
    try {
      const { rows } = await call<{ rows: Row[] }>(`board?dish=${dish}&when=${when}`)
      if (mine !== asked) return
      say(rows.length ? '' : t().ui.emptyBoard)
      list.replaceChildren(...rows.map((r) => {
        const li = document.createElement('li'), name = document.createElement('span'), score = document.createElement('b')
        li.value = r.place; li.classList.toggle('me', r.me)
        const place = document.createElement('i')
        place.textContent = String(r.place); name.textContent = r.name; score.textContent = String(r.score)
        li.append(place, name, score)
        return li
      }))
    } catch { if (mine === asked) say(t().ui.noBoard) }
  }
  /** Sends anything still waiting, then shows the board. */
  const refresh = async () => { label(); say(t().ui.loading); await Promise.all(DISHES.map(send)); label(); await load() }

  dialog.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-dish],[data-when]')
    if (!b) return
    if (b.dataset.dish) dish = b.dataset.dish as DishId | 'all'
    if (b.dataset.when) when = b.dataset.when as 'week' | 'ever'
    label(); void load()
  })
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const fault = $('nameFault'), button = $<HTMLButtonElement>('join')
    button.disabled = true; fault.hidden = true
    try {
      const got = await call<{ key: string; name: string }>('name', { name: input.value })
      store.set('board.key', got.key); store.set('board.name', got.name)
      naming = false; input.blur()
      void refresh()
    } catch (err) {
      const s = t().nameFaults
      fault.textContent = err instanceof Refused && err.message in s ? s[err.message as keyof typeof s] : t().ui.noBoard
      fault.hidden = false
    } finally { button.disabled = false }
  })
  $('rename').addEventListener('click', () => { naming = true; input.value = store.get('board.name') ?? ''; label(); input.focus() })
  const leave = $<HTMLDialogElement>('leave')
  $('remove').addEventListener('click', () => leave.showModal())
  $('stay').addEventListener('click', () => leave.close())
  $('leaveNow').addEventListener('click', async () => {
    leave.close()
    try { await call('leave', {}) } catch (e) { if (!(e instanceof Refused)) { say(t().ui.noBoard); return } }
    store.remove('board.key'); store.remove('board.name')
    input.value = ''
    void refresh()
  })
  $('boardDone').addEventListener('click', () => dialog.close())
  $('openBoard').hidden = !ONLINE
  $('openBoard').addEventListener('click', () => { naming = false; dialog.showModal(); void refresh() })
}
