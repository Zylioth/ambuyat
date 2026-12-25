import * as THREE from 'three'
import { gauge } from '../../hud.ts'
import { ambuyatLook } from '../../look.ts'
import { makeCacah, makeCandas, makePaintedMat } from '../../models.ts'
import { AMOUNT_GOOD } from '../../rules.ts'
import type { Step, StepHost } from '../../steps.ts'
import { t } from '../../text.ts'
import { BOWL_VIEW, CACAH_SCALE } from './cacah.ts'
import { dipScore } from './recipe.ts'

const SAUCE = 0.38 * CACAH_SCALE

/** Hold to lower the mouthful into the cacah, let go to lift it out. */
export function dipStep(host: StepHost): Step {
  const s = t().ambuyat, look = ambuyatLook.now()!, root = new THREE.Group()
  const cacah = makeCacah(look), candas = makeCandas(look)
  cacah.root.scale.setScalar(CACAH_SCALE)
  cacah.root.position.y = 0.05
  cacah.paste.visible = false
  candas.root.rotation.set(-0.35, 0, -0.3)
  candas.root.position.set(0, 2.1, 0)
  root.add(makePaintedMat(look), cacah.root, candas.root)
  const skin = candas.twirl.material as THREE.MeshStandardMaterial
  const plain = skin.color.clone(), red = new THREE.Color('#b4431c')

  let amount = 0, holding = false, done = false
  const bar = gauge(s.coated, AMOUNT_GOOD)
  host.gauges.append(bar.el)
  host.controls.replaceChildren()

  function release() {
    holding = false
    if (done || amount < 0.1) return
    done = true
    host.sound.plop()
    const r = dipScore(amount)
    host.finish(r.score, r.fault)
  }

  return {
    root,
    framing: { ...BOWL_VIEW, fitWidth: 1.45, minDistance: 5.4 },
    label: s.stages[3],
    touch(_x, _y, phase) { if (done) return; if (phase === 'down') holding = true; else if (phase === 'up') release() },
    key(k) { if (done) return; if (k === 'enter') holding = true; else if (!k && holding) release() },
    hint: () => (amount > AMOUNT_GOOD[1] ? s.hints.dipMuch : amount >= AMOUNT_GOOD[0] ? s.hints.dipGood : s.hints.dip),
    frame(dt) {
      const down = holding && !done
      candas.root.position.y += ((down ? SAUCE : 2.1) - candas.root.position.y) * Math.min(1, dt * (down ? 8 : 5))
      if (down && candas.root.position.y < SAUCE + 0.25) {
        amount = Math.min(1, amount + dt * 0.45)
        if (!host.kitchen.calm) candas.root.rotation.y += dt * 2
        if (amount >= 1) release()
      }
      skin.color.copy(plain).lerp(red, amount)
      bar.set(amount)
    },
  }
}
