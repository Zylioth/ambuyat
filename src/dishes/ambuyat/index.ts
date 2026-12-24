import type { MakeDish } from '../../dish.ts'
import { button, gauge, slider } from '../../hud.ts'
import { another } from '../../rules.ts'
import { t } from '../../text.ts'
import { AmbuyatScene } from './scene.ts'
import { HEAT_GOOD, KETTLE_CAPACITY, WATER_GOOD, hint, newGoo, score, step, thickness } from './sim.ts'

const heatAt = (v: number) => (v - 28) / 67
const waterAt = (v: number) => v / KETTLE_CAPACITY
let lastLine: string | undefined

export const make: MakeDish = ({ kitchen, sound, gauges, controls, begin }) => {
  const s = t().ambuyat
  const scene = new AmbuyatScene(kitchen), stir = scene.stir
  let goo = newGoo()
  let phase: 'cook' | 'lift' | 'done' | 'scored' = 'cook'
  let started = false, turning = 0, buzz = 0

  const heat = gauge(s.heat, [heatAt(HEAT_GOOD[0]), heatAt(HEAT_GOOD[1])]), water = gauge(s.water, [waterAt(WATER_GOOD[0]), waterAt(WATER_GOOD[1])])
  const start = () => { started = true; begin() }
  const tap = slider(s.pour, t().ui.levels, start)
  const lift = button(s.lift, () => { phase = 'lift'; tap.set(0); tap.input.disabled = true; scene.lift(); sound.plop() })
  const pour = () => (phase === 'cook' && goo.water < KETTLE_CAPACITY ? tap.value : 0)
  gauges.replaceChildren(heat.el, water.el)
  controls.replaceChildren(tap.el, lift.el)

  return {
    root: scene.root,
    label: () => s.stage,
    touch(x, y, phase) { if (phase === 'down') start(); if (phase !== 'up') scene.aim(x, y) },
    key(key) { if (key) start(); turning = key === 'right' ? 1 : key === 'left' ? -1 : 0 },
    hint: () => s.hints[hint(goo, pour(), stir.speed)],
    frame(dt, time) {
      if (turning) stir.turn(turning * 7 * dt)
      const thick = thickness(goo), cooking = phase === 'cook'
      scene.moveSpoon(dt, thick)
      if (cooking && started) step(goo, dt, pour(), stir.speed)
      if (cooking && thick > 0.5 && stir.speed > 0.3 && (buzz += dt) > 0.28) { buzz = 0; navigator.vibrate?.(8) }
      sound.update(pour(), cooking ? stir.speed : 0, thick, time)
      const settled = scene.update(dt, time, goo, pour(), cooking && stir.speed > 2.2)
      if (phase === 'lift' && settled) phase = 'done'
      heat.set(heatAt(goo.temp)); water.set(waterAt(goo.water))
      lift.enable(cooking && goo.water >= 0.3)
    },
    result() {
      if (phase !== 'done') return null
      phase = 'scored'
      const r = score(goo), [title, ...lines] = s.verdicts[r.verdict], nenek = lastLine = another(lines, lastLine)
      return { stars: r.total, quality: r.quality, title, nenek, voice: r.verdict === 'runny' || r.verdict === 'perfect' ? r.verdict : undefined, parts: [[s.texture, r.texture], [s.smooth, r.smooth]] }
    },
    reset() {
      goo = newGoo(); phase = 'cook'; started = false; turning = 0
      tap.set(0); tap.input.disabled = false; scene.reset()
    },
    dispose() { sound.quiet(); gauges.replaceChildren(); controls.replaceChildren() },
  }
}
