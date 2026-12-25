import type { Key } from '../../dish.ts'
import { button, gauge, slider } from '../../hud.ts'
import type { Step, StepHost } from '../../steps.ts'
import { t } from '../../text.ts'
import { AmbuyatScene } from './scene.ts'
import { HEAT_GOOD, KETTLE_CAPACITY, WATER_GOOD, hint, newGoo, score, step, thickness, type Goo } from './sim.ts'

const heatAt = (v: number) => (v - 28) / 67
const waterAt = (v: number) => v / KETTLE_CAPACITY
const turning = (k: Key | null) => (k === 'right' ? 1 : k === 'left' ? -1 : 0)

/** Pour hot water on the sago and stir until it turns clear. */
export function potStep(host: StepHost, cooked: (goo: Goo) => void): Step {
  const s = t().ambuyat, scene = new AmbuyatScene(host.kitchen), stir = scene.stir
  const goo = newGoo()
  let started = false, turn = 0, buzz = 0, done = false

  const heat = gauge(s.heat, [heatAt(HEAT_GOOD[0]), heatAt(HEAT_GOOD[1])]), water = gauge(s.water, [waterAt(WATER_GOOD[0]), waterAt(WATER_GOOD[1])])
  const start = () => { started = true; host.begin() }
  const tap = slider(s.pour, t().ui.levels, start)
  const ready = button(s.potDone, () => {
    done = true
    host.sound.quiet()
    cooked(goo)
    const r = score(goo)
    host.finish(r.quality, r.verdict === 'perfect' || r.verdict === 'good' ? undefined : r.verdict)
  })
  host.gauges.append(heat.el, water.el)
  host.controls.replaceChildren(tap.el, ready.el)
  const pour = () => (!done && goo.water < KETTLE_CAPACITY ? tap.value : 0)

  return {
    root: scene.root,
    label: s.stages[1],
    touch(x, y, phase) { if (phase === 'down') start(); if (phase !== 'up') scene.aim(x, y) },
    key(k) { if (k) start(); turn = turning(k) },
    hint: () => s.hints[hint(goo, pour(), stir.speed)],
    frame(dt, time) {
      if (turn) stir.turn(turn * 7 * dt)
      const thick = thickness(goo)
      scene.moveSpoon(dt, thick)
      if (!done && started) step(goo, dt, pour(), stir.speed)
      if (!done && thick > 0.5 && stir.speed > 0.3 && (buzz += dt) > 0.28) { buzz = 0; navigator.vibrate?.(8) }
      host.sound.update(pour(), done ? 0 : stir.speed, thick, time)
      scene.update(dt, time, goo, pour(), !done && stir.speed > 2.2)
      heat.set(heatAt(goo.temp)); water.set(waterAt(goo.water))
      ready.enable(!done && goo.water >= 0.3)
    },
  }
}
