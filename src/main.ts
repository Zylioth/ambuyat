import './style.css'
import { registerSW } from 'virtual:pwa-register'
import { Sound } from './audio.ts'
import type { Dish, MakeDish } from './dish.ts'
import { HOME, makeHome } from './home.ts'
import { COOKING, Kitchen } from './kitchen.ts'
import { lang, setLang, store, t, type DishId } from './text.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

/** Dishes load only when opened. One without a loader shows as coming soon. */
const DISHES: { id: DishId; load?: () => Promise<{ make: MakeDish }> }[] = [
  { id: 'ambuyat', load: () => import('./dishes/ambuyat/index.ts') },
  { id: 'wajid' },
  { id: 'panggang' },
]
const best = {
  get: (id: DishId) => Number(store.get(`${id}.best`)) || 0,
  set: (id: DishId, stars: number) => { if (stars > best.get(id)) store.set(`${id}.best`, String(stars)) },
}
const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)
const starLabel = (n: number) => t().ui.stars.replace('{n}', String(n))

const HOUSES: [number, number, number, string, string][] = [
  [18, 150, 1, '#c9563c', '#7b3a2a'], [76, 156, 0.8, '#e8c274', '#5f7f78'], [128, 151, 0.95, '#3f8f8c', '#7b3a2a'],
  [196, 158, 0.75, '#d98d4f', '#4b5f5a'], [330, 152, 0.95, '#e8c274', '#7b3a2a'],
]
$('houses').innerHTML = HOUSES.map(([x, y, s, wall, roof]) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M6 26v26M22 26v26M38 26v26M50 26v26" stroke="#4a3322" stroke-width="3"/>
  <rect x="4" y="4" width="48" height="24" fill="${wall}"/><path d="M-2 6L14-12h30L58 6z" fill="${roof}"/>
  <rect x="12" y="11" width="9" height="9" fill="#fff0c0"/><rect x="31" y="9" width="11" height="19" fill="#4a3322"/>
  <rect x="-4" y="27" width="64" height="4" fill="#4a3322"/></g>`).join('')

function start() {
  const stage = $<HTMLCanvasElement>('stage'), result = $<HTMLDialogElement>('result')
  const sound = new Sound()
  let dirty = true
  const kitchen = new Kitchen(stage, () => { dirty = true })

  let dish: Dish | null = null, open: DishId | null = null
  let table: ReturnType<typeof makeHome> | null = null
  let visit = 0, hintShown = '', hintAge = 0

  function relabel() {
    const s = t()
    document.documentElement.lang = lang
    for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) el.textContent = s.ui[el.dataset.t as keyof typeof s.ui]
    $('title').textContent = s.home.title
    $('lang').textContent = lang === 'en' ? 'Bahasa Melayu' : 'English'
    $('lang').lang = lang === 'en' ? 'ms' : 'en'
    $('sound').textContent = `${s.ui.sound}: ${sound.on ? s.ui.on : s.ui.off}`
    for (const { id, load } of DISHES) {
      const card = $(`dish-${id}`), stars = best.get(id), note = card.querySelector<HTMLElement>('small')!
      card.querySelector('b')!.textContent = s.dishes[id]
      note.textContent = !load ? s.home.soon : stars ? starText(stars) : s.home.notYet
      note.classList.toggle('stars', !!load && stars > 0)
      if (load && stars) note.setAttribute('aria-label', `${s.home.best}: ${starLabel(stars)}`); else note.removeAttribute('aria-label')
    }
    if (open) stage.setAttribute('aria-label', s.ambuyat.stage)
    dish?.relabel()
    hintShown = ''
  }

  function goHome() {
    visit++
    if (result.open) result.close()
    dish?.dispose()
    dish = null; open = null
    table = makeHome()
    kitchen.show(table.root, HOME)
    document.body.dataset.view = 'home'
    // The cards do the same job as tapping the food, so screen readers can skip the picture.
    stage.tabIndex = -1; stage.setAttribute('aria-hidden', 'true')
    relabel()
  }

  async function cook(id: DishId) {
    const load = DISHES.find((d) => d.id === id)?.load
    if (!load || open === id) return
    const mine = ++visit
    const card = $<HTMLButtonElement>(`dish-${id}`), note = card.querySelector('small')!
    note.textContent = t().ui.loading
    try {
      const { make } = await load()
      if (mine !== visit) return
      dish?.dispose()
      table = null; open = id
      dish = make({ kitchen, sound, gauges: $('gauges'), controls: $('controls'), begin: () => sound.start() })
      kitchen.show(dish.root, COOKING)
      document.body.dataset.view = 'cook'
      stage.tabIndex = 0; stage.removeAttribute('aria-hidden')
      relabel()
    } catch (e) {
      console.error(e)
      if (location.hash) history.replaceState(null, '', location.pathname)
      note.textContent = t().ui.noDish
    }
  }

  // The dish lives in the address, so the phone's Back button returns to the menu instead of closing the game.
  const route = () => {
    const id = DISHES.find((d) => d.load && `#${d.id}` === location.hash)?.id
    if (id) void cook(id); else if (open || !table) goHome()
  }
  addEventListener('hashchange', route)
  $('menu').addEventListener('click', () => { location.hash = '' })

  $('dishes').innerHTML = DISHES.map(({ id, load }) => `<button id="dish-${id}" type="button"${load ? '' : ' disabled'}><b></b><small></small></button>`).join('')
  for (const { id } of DISHES) $(`dish-${id}`).addEventListener('click', () => { location.hash = id })

  let held = false
  stage.addEventListener('pointerdown', (e) => {
    if (dish) { held = true; try { stage.setPointerCapture(e.pointerId) } catch { /* pointer already lifted */ } dish.touch(e.clientX, e.clientY, true) }
  })
  stage.addEventListener('pointermove', (e) => { if (held && dish) dish.touch(e.clientX, e.clientY, false) })
  for (const type of ['pointerup', 'pointercancel'] as const) stage.addEventListener(type, () => { held = false })
  stage.addEventListener('click', (e) => {
    const id = table && (kitchen.pick(e.clientX, e.clientY, table.dishes)?.userData.dish as DishId | undefined)
    if (id && DISHES.find((d) => d.id === id)?.load) location.hash = id
  })
  stage.addEventListener('keydown', (e) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (dir && dish) { e.preventDefault(); dish.key(dir) }
  })
  for (const type of ['keyup', 'blur'] as const) stage.addEventListener(type, () => dish?.key(0))

  $('again').addEventListener('click', () => result.close())
  $('toMenu').addEventListener('click', () => { location.hash = '' })
  result.addEventListener('close', () => dish?.reset())
  $('restart').addEventListener('click', () => { dish?.reset(); hintShown = '' })
  $('sound').addEventListener('click', () => { sound.toggle(); relabel() })
  $('lang').addEventListener('click', () => { setLang(lang === 'en' ? 'ms' : 'en'); relabel() })
  document.addEventListener('visibilitychange', () => { if (document.hidden) sound.pause(); else { sound.resume(); dirty = true } })

  function showResult() {
    const r = dish?.result()
    if (!r || !open) return
    best.set(open, r.stars)
    $('stars').textContent = starText(r.stars)
    $('stars').setAttribute('aria-label', starLabel(r.stars))
    $('verdict').textContent = r.title
    $('comment').textContent = `Nenek: "${r.nenek}"`
    $('parts').replaceChildren(...[...r.parts, [t().ui.best, best.get(open)] as [string, number]].map(([label, n]) => {
      const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd')
      dt.textContent = label; dd.textContent = `${n}/5`
      row.append(dt, dd)
      return row
    }))
    result.showModal()
  }

  let last = performance.now()
  function frame(now: number) {
    requestAnimationFrame(frame)
    const gap = (now - last) / 1000
    // 120 Hz phones draw every other frame, which looks the same here and saves battery.
    if (gap < 0.01) return
    last = now
    if (!dish) {
      if (dirty) { dirty = false; kitchen.render() }
      return
    }
    // A long gap means the player switched apps, so the pot waits for them.
    if (gap > 0.5) return
    const dt = Math.min(gap, 0.05)
    dish.frame(dt, now / 1000)
    // The result card covers a still scene, so there is nothing new to draw.
    if (result.open) return
    kitchen.render()
    kitchen.watchSpeed(dt)
    showResult()
    hintAge += dt
    const line = dish.hint()
    if (!result.open && line !== hintShown && (hintAge > 0.9 || !hintShown)) { $('hint').textContent = hintShown = line; hintAge = 0 }
  }
  route()
  requestAnimationFrame(frame)
}

type InstallEvent = Event & { prompt(): Promise<void> }
let installer: InstallEvent | undefined
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e as InstallEvent; $('install').hidden = false })
$('install').addEventListener('click', () => { void installer?.prompt(); $('install').hidden = true })
// iPads report themselves as Macs, but Macs have no touch screen.
const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
if (ios && !matchMedia('(display-mode: standalone)').matches && !import.meta.env.VITE_EMBED) $('iosTip').hidden = false

const update = registerSW({ onNeedRefresh() { $('update').hidden = false } })
$('update').addEventListener('click', () => void update(true))

try { start() } catch (e) {
  console.error(e)
  $('fail').textContent = t().ui.noWebgl
  $('fail').hidden = false
}
