import './style.css'
import { registerSW } from 'virtual:pwa-register'
import { Sound } from './audio.ts'
import { Kitchen } from './scene.ts'
import { HEAT_GOOD, KETTLE_CAPACITY, WATER_GOOD, hint, newGoo, score, step, thickness } from './sim.ts'
import { en as text } from './strings.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

const HOUSES: [number, number, number, string, string][] = [
  [18, 150, 1, '#c9563c', '#7b3a2a'], [76, 156, 0.8, '#e8c274', '#5f7f78'], [128, 151, 0.95, '#3f8f8c', '#7b3a2a'],
  [196, 158, 0.75, '#d98d4f', '#4b5f5a'], [330, 152, 0.95, '#e8c274', '#7b3a2a'],
]
$('houses').innerHTML = HOUSES.map(([x, y, s, wall, roof]) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M6 26v26M22 26v26M38 26v26M50 26v26" stroke="#4a3322" stroke-width="3"/>
  <rect x="4" y="4" width="48" height="24" fill="${wall}"/><path d="M-2 6L14-12h30L58 6z" fill="${roof}"/>
  <rect x="12" y="11" width="9" height="9" fill="#fff0c0"/><rect x="31" y="9" width="11" height="19" fill="#4a3322"/>
  <rect x="-4" y="27" width="64" height="4" fill="#4a3322"/></g>`).join('')

const heatPct = (t: number) => ((Math.min(95, Math.max(28, t)) - 28) / 67) * 100
const waterPct = (w: number) => (w / KETTLE_CAPACITY) * 100
function gauge(id: string, good: readonly [number, number], pct: (v: number) => number) {
  const zone = $(id).querySelector<HTMLElement>('.good')!, needle = $(id).querySelector<HTMLElement>('b')!
  zone.style.left = `${pct(good[0])}%`
  zone.style.width = `${pct(good[1]) - pct(good[0])}%`
  return (v: number) => { needle.style.left = `${pct(v)}%` }
}

const best = {
  get() { try { return Number(localStorage.getItem('ambuyat.best')) || 0 } catch { return 0 } },
  set(v: number) { try { localStorage.setItem('ambuyat.best', String(v)) } catch { /* private mode: play on without saving */ } },
}

function start() {
  const canvas = $<HTMLCanvasElement>('stage')
  const kitchen = new Kitchen(canvas)
  const sound = new Sound()
  const slider = $<HTMLInputElement>('pour'), lift = $<HTMLButtonElement>('lift'), result = $<HTMLDialogElement>('result')
  const setHeat = gauge('heat', HEAT_GOOD, heatPct), setWater = gauge('water', WATER_GOOD, waterPct)

  let goo = newGoo()
  let phase: 'cook' | 'lift' | 'done' = 'cook'
  let started = false, speed = 0, keyTurn = 0, hintShown = '', hintAge = 0, buzz = 0

  const pour = () => (phase === 'cook' && goo.water < KETTLE_CAPACITY ? Number(slider.value) / 100 : 0)
  const showPour = () => {
    const v = Number(slider.value)
    const label = text.pourLevels[v === 0 ? 0 : v < 35 ? 1 : v < 80 ? 2 : 3]
    slider.style.setProperty('--v', `${v}%`)
    slider.setAttribute('aria-valuetext', label)
    $('pourText').textContent = label
  }
  const begin = () => { started = true; sound.start() }

  function reset() {
    goo = newGoo(); phase = 'cook'; started = false; speed = 0
    slider.value = '0'; slider.disabled = false
    hintShown = ''
    showPour(); kitchen.reset()
  }

  function finish() {
    phase = 'done'
    const s = score(goo), [title, comment] = text.verdicts[s.verdict]
    if (s.total > best.get()) best.set(s.total)
    $('stars').textContent = '★'.repeat(s.total) + '☆'.repeat(5 - s.total)
    $('stars').setAttribute('aria-label', `${s.total} out of 5 stars`)
    $('verdict').textContent = title
    $('comment').textContent = comment
    $('sTexture').textContent = `${s.texture}/5`
    $('sSmooth').textContent = `${s.smooth}/5`
    $('sBest').textContent = `${Math.max(best.get(), s.total)}/5`
    result.showModal()
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId); begin(); kitchen.aim(e.clientX, e.clientY)
  })
  canvas.addEventListener('pointermove', (e) => { if (canvas.hasPointerCapture(e.pointerId)) kitchen.aim(e.clientX, e.clientY) })
  canvas.addEventListener('keydown', (e) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (dir) { e.preventDefault(); begin(); keyTurn = dir }
  })
  canvas.addEventListener('keyup', () => { keyTurn = 0 })
  canvas.addEventListener('blur', () => { keyTurn = 0 })
  slider.addEventListener('input', () => { begin(); showPour() })
  lift.addEventListener('click', () => { phase = 'lift'; slider.value = '0'; slider.disabled = true; showPour(); kitchen.lift(); sound.plop() })
  $('again').addEventListener('click', () => result.close())
  result.addEventListener('close', reset)
  $('restart').addEventListener('click', reset)
  $('sound').addEventListener('click', () => {
    const on = sound.toggle()
    $('sound').textContent = on ? text.soundOn : text.soundOff
    $('sound').setAttribute('aria-pressed', String(on))
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) sound.pause(); else sound.resume() })

  let last = performance.now()
  function frame(now: number) {
    requestAnimationFrame(frame)
    // A long gap means the player switched apps, so the pot waits for them.
    const real = (now - last) / 1000
    last = now
    if (real > 0.5) return
    const dt = Math.min(real, 0.05), time = now / 1000
    if (keyTurn) kitchen.turn(keyTurn * 7 * dt)
    const thick = thickness(goo)
    let v = 0
    for (let i = 0; i < 4; i++) v += kitchen.moveSpoon(dt / 4, thick) / 4
    // 3.2 bowl-units a second is about one comfortable turn.
    speed += (v / 3.2 - speed) * Math.min(1, dt * 7)
    if (phase === 'cook' && started) step(goo, dt, pour(), speed)

    if (phase === 'cook' && thick > 0.5 && speed > 0.3 && (buzz += dt) > 0.28) { buzz = 0; navigator.vibrate?.(8) }
    sound.update(pour(), phase === 'cook' ? speed : 0, thick, time)
    const settled = kitchen.render(dt, time, goo, pour(), phase === 'cook' && speed > 2.2)
    if (phase === 'lift' && settled) finish()

    setHeat(goo.temp); setWater(goo.water)
    lift.disabled = phase !== 'cook' || goo.water < 0.3
    hintAge += dt
    const line = text.hints[hint(goo, pour(), speed)]
    if (phase === 'cook' && line !== hintShown && (hintAge > 0.9 || !hintShown)) { $('hint').textContent = hintShown = line; hintAge = 0 }
  }
  showPour()
  requestAnimationFrame(frame)
}

type InstallEvent = Event & { prompt(): Promise<void> }
let installer: InstallEvent | undefined
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e as InstallEvent; $('install').hidden = false })
$('install').addEventListener('click', () => { void installer?.prompt(); $('install').hidden = true })
if (/iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches && !import.meta.env.VITE_EMBED) $('iosTip').hidden = false

const update = registerSW({ onNeedRefresh() { $('update').hidden = false } })
$('update').addEventListener('click', () => void update(true))

try { start() } catch (e) {
  console.error(e)
  $('fail').textContent = text.noWebgl
  $('fail').hidden = false
}
