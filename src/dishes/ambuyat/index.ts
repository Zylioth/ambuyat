import type { MakeDish } from '../../dish.ts'
import { t } from '../../text.ts'
import { AmbuyatScene } from './scene.ts'
import { HEAT_GOOD, KETTLE_CAPACITY, WATER_GOOD, hint, newGoo, score, step, thickness } from './sim.ts'

const heatPct = (v: number) => ((Math.min(95, Math.max(28, v)) - 28) / 67) * 100
const waterPct = (v: number) => (v / KETTLE_CAPACITY) * 100

function gauge(good: readonly [number, number], pct: (v: number) => number) {
  const el = document.createElement('div')
  el.className = 'gauge'
  el.innerHTML = '<span></span><div class="track"><i class="good"></i><b></b></div>'
  const label = el.querySelector('span')!, zone = el.querySelector<HTMLElement>('.good')!, needle = el.querySelector<HTMLElement>('b')!
  zone.style.left = `${pct(good[0])}%`
  zone.style.width = `${pct(good[1]) - pct(good[0])}%`
  let shown = -1
  return { el, label, set(v: number) { const p = Math.round(pct(v) * 2) / 2; if (p !== shown) needle.style.left = `${shown = p}%` } }
}

export const make: MakeDish = ({ kitchen, sound, gauges, controls, begin }) => {
  const scene = new AmbuyatScene(kitchen)
  const heat = gauge(HEAT_GOOD, heatPct), water = gauge(WATER_GOOD, waterPct)
  gauges.replaceChildren(heat.el, water.el)
  controls.innerHTML = `<label for="pour"><span></span><output id="pourText" for="pour"></output></label>
    <input id="pour" type="range" min="0" max="100" step="5" value="0">
    <button id="lift" type="button" class="main" disabled></button>`
  const slider = controls.querySelector<HTMLInputElement>('#pour')!, lift = controls.querySelector<HTMLButtonElement>('#lift')!
  const pourLabel = controls.querySelector('label span')!, pourText = controls.querySelector('output')!

  let goo = newGoo()
  let phase: 'cook' | 'lift' | 'done' | 'scored' = 'cook'
  let started = false, speed = 0, turning = 0, buzz = 0

  const pour = () => (phase === 'cook' && goo.water < KETTLE_CAPACITY ? Number(slider.value) / 100 : 0)
  const start = () => { started = true; begin() }
  const showPour = () => {
    const v = Number(slider.value)
    const label = t().ambuyat.pourLevels[v === 0 ? 0 : v < 35 ? 1 : v < 80 ? 2 : 3]
    slider.style.setProperty('--v', `${v}%`)
    slider.setAttribute('aria-valuetext', label)
    pourText.textContent = label
  }
  const relabel = () => {
    const s = t().ambuyat
    heat.label.textContent = s.heat; water.label.textContent = s.water
    pourLabel.textContent = s.pour; lift.textContent = s.lift
    showPour()
  }

  slider.addEventListener('input', () => { start(); showPour() })
  lift.addEventListener('click', () => {
    phase = 'lift'; slider.value = '0'; slider.disabled = true
    showPour(); scene.lift(); sound.plop()
  })
  relabel()

  return {
    root: scene.root,
    relabel,
    touch(x, y, down) { if (down) start(); scene.aim(x, y) },
    key(direction) { if (direction) start(); turning = direction },
    hint: () => t().ambuyat.hints[hint(goo, pour(), speed)],
    frame(dt, time) {
      if (turning) scene.turn(turning * 7 * dt)
      const thick = thickness(goo)
      let v = 0
      for (let i = 0; i < 4; i++) v += scene.moveSpoon(dt / 4, thick) / 4
      // 3.2 bowl-units a second is about one comfortable turn.
      speed += (v / 3.2 - speed) * Math.min(1, dt * 7)
      const cooking = phase === 'cook'
      if (cooking && started) step(goo, dt, pour(), speed)
      if (cooking && thick > 0.5 && speed > 0.3 && (buzz += dt) > 0.28) { buzz = 0; navigator.vibrate?.(8) }
      sound.update(pour(), cooking ? speed : 0, thick, time)
      const settled = scene.update(dt, time, goo, pour(), cooking && speed > 2.2)
      if (phase === 'lift' && settled) phase = 'done'
      heat.set(goo.temp); water.set(goo.water)
      const locked = !cooking || goo.water < 0.3
      if (lift.disabled !== locked) lift.disabled = locked
    },
    result() {
      if (phase !== 'done') return null
      phase = 'scored'
      const s = score(goo), [title, nenek] = t().ambuyat.verdicts[s.verdict]
      return { stars: s.total, title, nenek, parts: [[t().ambuyat.texture, s.texture], [t().ambuyat.smooth, s.smooth]] }
    },
    reset() {
      goo = newGoo(); phase = 'cook'; started = false; speed = 0; turning = 0
      slider.value = '0'; slider.disabled = false
      showPour(); scene.reset()
    },
    dispose() { sound.update(0, 0, 0, 0); gauges.replaceChildren(); controls.replaceChildren() },
  }
}
