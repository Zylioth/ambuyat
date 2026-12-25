import './style.css'
import { registerSW } from 'virtual:pwa-register'
import ambuyatReward from './assets/ambuyat/reward.webp'
import panggangReward from './assets/panggang/reward.webp'
import penyaramReward from './assets/penyaram/reward.webp'
import wajidReward from './assets/wajid/reward.webp'
import { badges, setUpBadges } from './badges.ts'
import { finishRun, setUpBoard, startRun } from './board.ts'
import { CHANNELS, Sound } from './audio.ts'
import { another, clock, meets, orderFor, ordersFor, plateFor, points, today, untilPlate } from './rules.ts'
import type { Dish, Key, MakeDish } from './dish.ts'
import { HOME, makeHome } from './home.ts'
import { COOKING, Kitchen } from './kitchen.ts'
import { usePlate } from './models.ts'
import { PLATE_COUNT, platePicture } from './plates.ts'
import { ambuyatLook, panggangLook, penyaramLook, wajidLook } from './look.ts'
import { setUpShare, type Shared } from './share.ts'
import { countVisit } from './visit.ts'
import { canAdd, installed, ios, popUp, setUpNews, showHomeSteps, showNotes, updateReady } from './news.ts'
import { lang, setLang, store, t, type DishId, type Scold } from './text.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

/** Dishes load only when opened. One without a loader shows as coming soon. */
const DISHES: { id: DishId; load?: () => Promise<{ make: MakeDish }> }[] = [
  { id: 'ambuyat', load: () => Promise.all([import('./dishes/ambuyat/index.ts'), ambuyatLook.load()]).then(([dish]) => dish) },
  { id: 'wajid', load: () => Promise.all([import('./dishes/wajid/index.ts'), wajidLook.load()]).then(([dish]) => dish) },
  { id: 'panggang', load: () => Promise.all([import('./dishes/panggang/index.ts'), panggangLook.load()]).then(([dish]) => dish) },
  { id: 'penyaram', load: () => Promise.all([import('./dishes/penyaram/index.ts'), penyaramLook.load(), ambuyatLook.load()]).then(([dish]) => dish) },
]
/** The scoldings that make sense for each dish. */
const SCOLDS: Record<DishId, Scold[]> = {
  ambuyat: ['palui', 'bida', 'babal', 'palis'],
  wajid: ['bida', 'lului', 'babal', 'palis'],
  panggang: ['bida', 'lului', 'palis'],
  penyaram: ['bida', 'lului', 'babal', 'palis'],
}
/** Blender's picture of the dish, shown for five stars. */
const REWARD: Record<DishId, string> = { ambuyat: ambuyatReward, wajid: wajidReward, panggang: panggangReward, penyaram: penyaramReward }
const saved = (key: string) => Number(store.get(key)) || 0
const best = {
  get: (id: DishId) => saved(`${id}.best`),
  points: (id: DishId) => saved(`${id}.points`),
  /** Stars and points each keep their own best. Returns true when the points beat an earlier score. */
  set(id: DishId, stars: number, score: number) {
    const before = best.points(id)
    if (stars > best.get(id)) store.set(`${id}.best`, String(stars))
    if (score > before) store.set(`${id}.points`, String(score))
    return before > 0 && score > before
  },
  any: () => orders.count() > 0 || DISHES.some(({ id }) => best.get(id) || best.points(id)),
  clear() { for (const { id } of DISHES) { store.remove(`${id}.best`); store.remove(`${id}.points`) } store.remove('orders.count'); store.remove('orders.day'); store.remove('plate'); badges.clear() },
}
const orders = {
  count: () => saved('orders.count'),
  now: () => orderFor(today() + orders.count()),
  finish() { store.set('orders.count', String(orders.count() + 1)) },
}
/** The plate the player picked, or the newest one they have won. */
const plateNow = () => { const won = plateFor(orders.count()), picked = store.get('plate'); return picked === null ? won : Math.min(won, Number(picked) || 0) }
/** What nenek asks for next. */
function orderText() {
  const s = t(), o = orders.now()
  return (o.score ? s.ui.orderScore : s.ui.orderTime).replace('{dish}', s.dishes[o.dish]).replace('{n}', o.score ? String(o.score) : clock(o.seconds!))
}
const KEYS: Record<string, Key> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'enter', ' ': 'enter' }
const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)
const starLabel = (n: number) => t().ui.stars.replace('{n}', String(n))

/** The loading screen itself is in index.html, so it can show before this file arrives. */
function loading(on: boolean) {
  if (on) $('loading').querySelector('p')!.textContent = t().ui.wait
  $('loading').hidden = !on
}

function start() {
  const stage = $<HTMLCanvasElement>('stage'), result = $<HTMLDialogElement>('result'), settings = $<HTMLDialogElement>('settings')
  const sound = new Sound()
  let dirty = true
  const kitchen = new Kitchen(stage, () => { dirty = true })
  if (import.meta.env.DEV) Object.assign(window, { kitchen })

  let dish: Dish | null = null, open: DishId | null = null
  let table: ReturnType<typeof makeHome> | null = null
  let visit = 0, hintShown = '', hintAge = 0
  /** Seconds spent cooking this dish. It waits while the game is paused. */
  let seconds = 0, timing = false
  const showClock = () => { $('clock').hidden = !timing; const now = clock(seconds); if ($('clock').textContent !== now) $('clock').textContent = now }
  const resetClock = () => { seconds = 0; timing = false; showClock() }

  function relabel() {
    const s = t()
    document.documentElement.lang = lang
    for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) el.textContent = String(s.ui[el.dataset.t as keyof typeof s.ui])
    for (const el of document.querySelectorAll<HTMLElement>('[data-l]')) el.setAttribute('aria-label', String(s.ui[el.dataset.l as keyof typeof s.ui]))
    $('title').textContent = orderText()
    const icon = $('openPlates').querySelector('canvas')!.getContext('2d')!
    icon.clearRect(0, 0, 96, 96); icon.drawImage(platePicture(plateNow()), 0, 0, 96, 96)
    $('newGame').hidden = !best.any()
    $('lang').textContent = lang === 'en' ? 'Bahasa Melayu' : 'English'
    $('lang').lang = lang === 'en' ? 'ms' : 'en'
    $('full').textContent = document.fullscreenElement ? t().ui.fullOff : t().ui.fullOn
    for (const c of CHANNELS) $(`volume-${c}`).previousElementSibling!.querySelector('span')!.textContent = s.ui[c]
    $('sound').textContent = `${s.ui.sound}: ${sound.on ? s.ui.on : s.ui.off}`
    for (const { id, load } of DISHES) {
      const card = $(`dish-${id}`), stars = best.get(id), note = card.querySelector<HTMLElement>('small')!
      card.querySelector('b')!.textContent = s.dishes[id]
      note.textContent = !load ? s.home.soon : stars ? starText(stars) : s.home.notYet
      card.querySelector('i')!.textContent = load && best.points(id) ? String(best.points(id)) : ''
      note.classList.toggle('stars', !!load && stars > 0)
      if (load && stars) note.setAttribute('aria-label', `${s.home.best}: ${starLabel(stars)}`); else note.removeAttribute('aria-label')
    }
    hintShown = ''
  }

  /** Sticks each name tag in front of its dish, wherever the camera put it. */
  function placeTags() {
    if (document.body.dataset.view !== 'home') return
    for (const o of table!.dishes) {
      const tag = $(`dish-${o.userData.dish}`), { x, y } = kitchen.screenOf(o.userData.tag), half = tag.offsetWidth / 2 + 6
      tag.style.left = `${Math.min(innerWidth - half, Math.max(half, x))}px`
      tag.style.top = `${Math.min(innerHeight - tag.offsetHeight - 12, y)}px`
    }
  }

  /** Both the start screen and the dish menu show nenek's table. */
  function showTable(view: 'start' | 'home') {
    visit++
    if (result.open) result.close()
    dish?.dispose()
    dish = null; open = null
    usePlate(plateNow())
    table = makeHome()
    kitchen.show(table.root, HOME)
    document.body.dataset.view = view
    // The cards do the same job as tapping the food, so screen readers can skip the picture.
    stage.tabIndex = -1; stage.setAttribute('aria-hidden', 'true')
    relabel()
    popUp()
  }

  async function cook(id: DishId) {
    const load = DISHES.find((d) => d.id === id)?.load
    if (!load || open === id) return
    const mine = ++visit
    const card = $<HTMLButtonElement>(`dish-${id}`), note = card.querySelector('small')!
    note.textContent = t().ui.loading
    const slow = setTimeout(() => loading(true), 250)
    try {
      const { make } = await load()
      if (mine !== visit) return
      dish?.dispose()
      table = null; open = id
      dish = make({ kitchen, sound, gauges: $('gauges'), controls: $('controls'), begin: () => { sound.start(); if (!timing) startRun(id); timing = true } })
      resetClock()
      kitchen.show(dish.root, COOKING)
      document.body.dataset.view = 'cook'
      stage.tabIndex = 0; stage.removeAttribute('aria-hidden')
      relabel()
    } catch (e) {
      console.error(e)
      if (mine !== visit) return
      history.replaceState(null, '', '#menu')
      showTable('home')
      note.textContent = t().ui.noDish
    } finally {
      clearTimeout(slow)
      if (opened) loading(false)
    }
  }

  const plates = $<HTMLDialogElement>('plates')
  function listPlates() {
    const s = t().ui, count = orders.count(), on = plateNow()
    $('plateList').replaceChildren(...Array.from({ length: PLATE_COUNT }, (_, n) => {
      const b = document.createElement('button'), name = document.createElement('b'), note = document.createElement('span'), left = ordersFor(n) - count
      const picture = document.createElement('canvas')
      picture.width = picture.height = 192; picture.getContext('2d')!.drawImage(platePicture(n), 0, 0, 192, 192)
      b.type = 'button'; b.disabled = left > 0; b.setAttribute('aria-pressed', String(n === on))
      name.textContent = s.plateNames[n]
      note.textContent = left > 0 ? s.plateLeft.replace('{n}', String(left)) : n === on ? s.plateOn : ''
      b.append(picture, name, note)
      b.addEventListener('click', () => { store.set('plate', String(n)); showTable('home'); listPlates(); $('plateList').querySelectorAll('button')[n].focus() })
      return b
    }))
  }
  $('openPlates').addEventListener('click', () => { listPlates(); plates.showModal() })
  $('platesDone').addEventListener('click', () => plates.close())

  // The dish lives in the address, so the phone's Back button goes dish, menu, start screen instead of closing the game.
  const route = () => {
    for (const d of [settings, ...['note', 'fresh', 'board', 'leave', 'badges', 'plates', 'share'].map((id) => $<HTMLDialogElement>(id))]) if (d.open) d.close()
    const id = DISHES.find((d) => d.load && `#${d.id}` === location.hash)?.id
    if (id) void cook(id); else showTable(location.hash === '#menu' ? 'home' : 'start')
  }
  addEventListener('hashchange', route)
  for (const id of ['play', 'menu', 'toMenu']) $(id).addEventListener('click', () => { location.hash = 'menu' })
  $('back').addEventListener('click', () => { location.hash = '' })

  $('dishes').innerHTML = DISHES.map(({ id, load }) => `<button id="dish-${id}" type="button"${load ? '' : ' disabled'}><b></b><small></small><i></i></button>`).join('')
  for (const { id } of DISHES) $(`dish-${id}`).addEventListener('click', () => { location.hash = id })

  document.addEventListener('pointerdown', () => sound.start())

  for (const c of CHANNELS) {
    const el = document.createElement('div')
    el.className = 'slider'
    el.innerHTML = `<label for="volume-${c}"><span></span><output for="volume-${c}"></output></label><input id="volume-${c}" type="range" min="0" max="100" step="5" value="${sound.volume[c]}">`
    const input = el.querySelector('input')!
    const show = () => { input.style.setProperty('--v', `${input.value}%`); el.querySelector('output')!.textContent = `${input.value}%` }
    input.addEventListener('input', () => { show(); sound.setVolume(c, Number(input.value)) })
    // The music and river are always playing. The other two need a sample to judge by.
    if (c === 'cooking' || c === 'voice') input.addEventListener('change', () => { if (c === 'voice') void sound.say('runny'); else sound.play('fan') })
    show()
    $('volumes').append(el)
  }
  settings.addEventListener('close', () => sound.hush())

  let held = false
  stage.addEventListener('pointerdown', (e) => {
    if (dish) { held = true; try { stage.setPointerCapture(e.pointerId) } catch { /* pointer already lifted */ } dish.touch(e.clientX, e.clientY, 'down') }
  })
  stage.addEventListener('pointermove', (e) => { if (held && dish) dish.touch(e.clientX, e.clientY, 'move') })
  for (const type of ['pointerup', 'pointercancel'] as const) stage.addEventListener(type, (e) => { if (held) dish?.touch(e.clientX, e.clientY, 'up'); held = false })
  stage.addEventListener('click', (e) => {
    const id = table && (kitchen.pick(e.clientX, e.clientY, table.dishes)?.userData.dish as DishId | undefined)
    if (id && DISHES.find((d) => d.id === id)?.load) location.hash = id
  })
  stage.addEventListener('keydown', (e) => {
    const key = KEYS[e.key]
    if (!key || !dish) return
    e.preventDefault()
    if (!e.repeat) dish.key(key)
  })
  for (const type of ['keyup', 'blur'] as const) stage.addEventListener(type, () => dish?.key(null))

  $('again').addEventListener('click', () => result.close())
  result.addEventListener('close', () => { sound.hush(); dish?.reset(); resetClock() })
  $('restart').addEventListener('click', () => { settings.close(); dish?.reset(); resetClock(); hintShown = '' })
  $('sound').addEventListener('click', () => { sound.toggle(); relabel() })
  for (const b of document.querySelectorAll('.settings')) b.addEventListener('click', () => {
    const s = t().ui
    sound.quiet()
    $('settingsTitle').textContent = dish ? s.paused : s.settings
    $('done').textContent = dish ? s.resume : s.done
    $('cooking').hidden = !dish
    // Changing language or wiping progress belongs on the menu, not in the middle of a dish.
    $('menuOnly').hidden = !!dish
    settings.showModal()
  })
  $('done').addEventListener('click', () => settings.close())
  const fresh = $<HTMLDialogElement>('fresh')
  $('newGame').addEventListener('click', () => { settings.close(); fresh.showModal() })
  $('keep').addEventListener('click', () => fresh.close())
  $('erase').addEventListener('click', () => { best.clear(); fresh.close(); showTable('start') })
  $('lang').addEventListener('click', () => { setLang(lang === 'en' ? 'ms' : 'en'); relabel() })
  setUpNews(best.any() || store.get('visit.day') !== null || store.get('news') !== null, relabel, () => void sound.say('hello'))
  setUpBoard(); setUpBadges(); countVisit()
  for (const b of document.querySelectorAll('.news')) b.addEventListener('click', showNotes)
  $('install').hidden = !canAdd()
  $('install').addEventListener('click', () => showHomeSteps(best.any()))
  // An iPhone cannot make a page full screen; its home screen icon does that instead.
  const full = $('full')
  full.hidden = !document.fullscreenEnabled || installed() || (ios && /iPhone/.test(navigator.userAgent))
  const nameFull = () => { full.textContent = document.fullscreenElement ? t().ui.fullOff : t().ui.fullOn }
  full.addEventListener('click', () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}))
  document.addEventListener('fullscreenchange', nameFull)
  const share = setUpShare()
  let shared: Shared | undefined
  $('openShare').addEventListener('click', () => { if (shared) void share(shared) })
  document.addEventListener('visibilitychange', () => { if (document.hidden) sound.pause(); else { sound.resume(); dirty = true } })

  let lastScold: Scold | undefined
  function scold(id: DishId) {
    return lastScold = another(SCOLDS[id], lastScold)
  }

  function showResult() {
    const r = dish?.result()
    if (!r || !open) return
    const score = points(open, r.quality, seconds), record = best.set(open, r.stars, score)
    $('points').querySelector('b')!.textContent = String(score)
    $('took').textContent = record ? t().ui.record : `${t().ui.time} ${clock(seconds)}`
    $('stars').replaceChildren(...[...starText(r.stars)].map((star, i) => {
      const el = document.createElement('span')
      el.textContent = star
      if (i < r.stars) { el.className = 'won'; el.style.setProperty('--i', String(i)) }
      return el
    }))
    const before = plateFor(orders.count()), order = orders.now(), filled = meets(order, open, r.stars, score, seconds), missed = !filled && order.dish === open && r.stars > 1 ? orderText() : ''
    if (filled) orders.finish()
    const plate = plateFor(orders.count()), left = untilPlate(orders.count())
    // A plate just won goes straight on the table.
    if (plate > before) store.set('plate', String(plate))
    result.classList.toggle('angry', r.stars === 1)
    const prize = r.stars === 5 ? REWARD[open] : undefined
    $('reward').hidden = !prize
    if (prize) $('reward').querySelector('img')!.src = prize
    $('stars').setAttribute('aria-label', starLabel(r.stars))
    $('verdict').textContent = r.title
    const shout = r.stars === 1 ? scold(open) : undefined
    $('comment').textContent = shout ? t().scold[shout] : r.nenek
    if (shout) badges.heard(shout)
    const each = (get: (id: DishId) => number) => Object.fromEntries(DISHES.map(({ id }) => [id, get(id)])) as Record<DishId, number>
    const fresh = badges.check({ stars: each(best.get), points: each(best.points), orders: orders.count(), now: { dish: open, stars: r.stars, seconds, shooed: r.shooed } })
    $('order').hidden = !filled && !missed && !fresh.length
    $('order').classList.toggle('missed', !!missed && !fresh.length)
    $('order').textContent = [filled && (plate > before ? t().ui.orderPlate.replace('{n}', t().ui.plateNames[plate]) : left ? t().ui.morePlates.replace('{n}', String(left)) : t().ui.orderDone), !fresh.length && missed && t().ui.orderMissed.replace('{n}', missed), fresh.length && t().ui.newBadge.replace('{n}', fresh.join(', '))].filter(Boolean).join(' ')
    shared = { dish: open, stars: r.stars, score, time: clock(seconds), quote: $('comment').textContent }
    $('parts').replaceChildren(...r.parts.map(([label, n]) => {
      const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd')
      dt.textContent = label; dd.textContent = `${n}/5`
      row.append(dt, dd)
      return row
    }))
    const mine = visit, card = dish
    void finishRun(open, r.quality, seconds).then((place) => { if (place && result.open && mine === visit && card === dish) $('took').textContent = t().ui.placed.replace('{n}', String(place)) })
    result.showModal()
    const voice = shout ?? (r.stars === 5 ? 'perfect' : r.voice)
    if (voice) void sound.say(voice)
  }

  let last = performance.now(), opened = false
  const shown = () => { loading(false); popUp() }
  function frame(now: number) {
    requestAnimationFrame(frame)
    const gap = (now - last) / 1000
    // 120 Hz phones draw every other frame, which looks the same here and saves battery.
    if (gap < 0.01) return
    last = now
    if (!dish) {
      if (dirty) { dirty = false; kitchen.render(); placeTags(); if (!opened) { opened = true; requestAnimationFrame(shown) } }
      return
    }
    if (!opened) { opened = true; requestAnimationFrame(shown) }
    if (settings.open) return
    // A long gap means the player switched apps, so the pot waits for them.
    if (gap > 0.5) return
    const dt = Math.min(gap, 0.05)
    dish.frame(dt, now / 1000)
    if (timing && !result.open) { seconds += dt; showClock() }
    // The result card covers a still scene, so there is nothing new to draw.
    if (result.open) return
    kitchen.render()
    kitchen.watchSpeed(dt)
    showResult()
    hintAge += dt
    const line = dish.hint()
    if (!result.open && line !== hintShown && (hintAge > 0.9 || !hintShown || line === dish.saying?.())) { $('hint').textContent = hintShown = line; hintAge = 0; stage.setAttribute('aria-label', dish.label()) }
  }
  route()
  // The table shows plain food until Blender's arrives, and keeps it if it never does.
  void Promise.allSettled([ambuyatLook.load(), wajidLook.load(), panggangLook.load(), penyaramLook.load()]).then(() => { if (table) { table = makeHome(); kitchen.show(table.root, HOME) } })
  requestAnimationFrame(frame)
}

let registration: ServiceWorkerRegistration | undefined
const update = registerSW({
  onNeedRefresh() { $('update').hidden = false; updateReady(() => void update(true)) },
  onRegisteredSW(_url, r) { registration = r },
})
$('update').addEventListener('click', () => void update(true))
// An installed game can stay open for days, so look again each time it comes back.
document.addEventListener('visibilitychange', () => { if (!document.hidden) void registration?.update().catch(() => {}) })

try { start() } catch (e) {
  console.error(e)
  loading(false)
  $('fail').textContent = t().ui.noWebgl
  $('fail').hidden = false
}
