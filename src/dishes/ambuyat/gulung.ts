import type { Key } from '../../dish.ts'
import { button, gauge } from '../../hud.ts'
import type { Step, StepHost } from '../../steps.ts'
import { t } from '../../text.ts'
import { AmbuyatScene } from './scene.ts'
import { WIND_GOOD, gulungScore } from './recipe.ts'
import { thickness, type Goo } from './sim.ts'

/** Turns of the candas that fill it completely. */
const TURNS = 5

/** Twirl the candas in the bowl to wind up a mouthful, then lift it. */
export function gulungStep(host: StepHost, goo: Goo): Step {
  const s = t().ambuyat, scene = new AmbuyatScene(host.kitchen), stir = scene.stir, thick = thickness(goo)
  let wound = 0, flung = 0, turn = 0, angle = stir.pos.angle(), lifted = false
  scene.wind(goo)

  const bar = gauge(s.wound, WIND_GOOD)
  const lift = button(s.lift, () => { lifted = true; scene.lift(); host.sound.plop() })
  host.gauges.append(bar.el)
  host.controls.replaceChildren(lift.el)

  return {
    root: scene.root,
    label: s.stages[2],
    touch(x, y, phase) { if (phase !== 'up' && !lifted) scene.aim(x, y) },
    key(k: Key | null) { turn = k === 'right' ? 1 : k === 'left' ? -1 : 0 },
    hint() {
      const h = s.hints
      if (stir.speed > 2.4) return h.windFast
      if (wound > WIND_GOOD[1]) return h.windMuch
      if (wound >= WIND_GOOD[0]) return h.windGood
      return wound > 0.2 ? h.windMore : h.wind
    },
    frame(dt, time) {
      if (turn && !lifted) stir.turn(turn * 7 * dt)
      scene.moveSpoon(dt, thick)
      const now = stir.pos.angle()
      const moved = Math.abs(Math.atan2(Math.sin(now - angle), Math.cos(now - angle)))
      angle = now
      if (!lifted && stir.speed > 0.15) {
        wound = Math.min(1, wound + moved / (Math.PI * 2 * TURNS))
        if (stir.speed > 2.4) flung = Math.min(0.6, flung + dt * 0.25)
      }
      scene.wound = wound
      host.sound.update(0, lifted ? 0 : stir.speed, thick, time)
      const settled = scene.update(dt, time, goo, 0, !lifted && stir.speed > 2.4)
      bar.set(wound)
      lift.enable(!lifted && wound > 0.15)
      if (lifted && settled) {
        const r = gulungScore(wound, flung, thick)
        host.finish(r.score, r.fault)
      }
    },
  }
}
