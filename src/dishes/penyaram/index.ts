import * as THREE from 'three'
import type { Key, MakeDish } from '../../dish.ts'
import { button, gauge, slider } from '../../hud.ts'
import { ambuyatLook, penyaramLook } from '../../look.ts'
import { KUALI_Y, bowlRadiusAt, makeBowl, makeKuali, makePaintedMat, makePenyaram, makeSpoon, makeStove } from '../../models.ts'
import { AMOUNT_GOOD } from '../../rules.ts'
import { steppedDish, verdict, type Step, type StepHost } from '../../steps.ts'
import { Stirrer } from '../../stirrer.ts'
import { t } from '../../text.ts'
import { GooSurface, Strand, type Palette } from '../ambuyat/goo.ts'
import { BROWN_GOOD, HEAT_GOOD, batterScore, fry, fryScore, heatOil, pourScore, splash, type Fry } from './sim.ts'

const BATTER: Palette = { raw: [[0.9, 0.86, 0.76], [0.97, 0.95, 0.88]], done: [[0.42, 0.2, 0.06], [0.56, 0.3, 0.1]], alpha: 0.96 }
const std = (color: string, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })
/** Where the oil sits in the wok, and how wide it is there. */
const OIL = KUALI_Y + 0.27, OIL_R = 1.12

/** What one step hands to the next: the batter in the wok. */
type Pan = { size: number; wobble: number; angle: number; temp: number; flame: number }

/** Fill each cup to the line, then stir until there are no lumps. */
function mix(host: StepHost): Step {
  const s = t().penyaram, look = ambuyatLook.now()!, root = new THREE.Group()
  const goo = new GooSurface(BATTER), spoon = makeSpoon(), stir = new Stirrer()
  const colours = ['#f6f0e2', '#eadcb8', '#5a2a0a']
  const stream = new Strand(14, std(colours[0], 0.35))
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.45, 24), std(colours[0], 0.5))
  cup.castShadow = true
  root.add(makePaintedMat(look), makeBowl(look.bowl), goo.mesh, spoon, cup, stream.mesh)

  const names = [s.riceFlour, s.wheatFlour, s.syrup]
  const bars = names.map((n) => gauge(n, AMOUNT_GOOD)), smooth = gauge(s.smooth, [0.95, 1])
  host.gauges.append(bars[0].el)
  host.controls.replaceChildren()
  const filled = [0, 0, 0]
  let at = 0, holding = false, mixed = 0, keys = 0, level = 0.2
  goo.mesh.visible = spoon.visible = false

  function release() {
    holding = false
    if (at > 2 || filled[at] < 0.2) return
    host.sound.plop()
    at++
    if (at < 3) {
      bars[at - 1].el.replaceWith(bars[at].el)
      cup.material.color.set(colours[at]); (stream.mesh.material as THREE.MeshStandardMaterial).color.set(colours[at])
    } else { bars[2].el.replaceWith(smooth.el); spoon.visible = true }
  }

  return {
    root,
    label: s.stages[0],
    touch(x, y, phase) {
      if (at < 3) { if (phase === 'down') holding = true; else if (phase === 'up') release() }
      else if (phase !== 'up') stir.aim(host.kitchen.pointAt(x, y, level), bowlRadiusAt(level))
    },
    key(k: Key | null) {
      keys = k === 'right' ? 1 : k === 'left' ? -1 : 0
      if (at < 3) { if (k === 'enter') holding = true; else if (!k && holding) release() }
    },
    hint: () => (at < 3 ? (filled[at] > AMOUNT_GOOD[1] ? s.hints.full : s.hints.pour[at]) : s.hints.mix),
    frame(dt, time) {
      const pouring = holding && at < 3
      if (pouring) {
        filled[at] = Math.min(1, filled[at] + dt * 0.45)
        bars[at].set(filled[at])
        if (filled[at] >= 1) release()
      }
      const total = filled[0] + filled[1] + filled[2]
      level += (0.2 + total * 0.12 - level) * Math.min(1, dt * 5)
      goo.mesh.visible = total > 0.02
      cup.visible = at < 3
      cup.position.set(pouring ? 0.5 : 1.25, pouring ? 2.1 : 1.6, -0.3)
      cup.rotation.z = pouring ? 1.9 : 0
      if (pouring && at < 3) {
        stream.mesh.visible = true
        stream.shape((u, o) => { o.set(0.22 - u * 0.2, 2.05 + (level - 2.05) * u, -0.3); return (at === 2 ? 0.045 : 0.07) * (1 - u * 0.3) * (1 + 0.2 * Math.sin(u * 20 - time * 30)) })
      } else stream.mesh.visible = false
      if (at === 3) {
        if (keys) stir.turn(keys * 7 * dt)
        stir.move(dt, 0.45)
        mixed = Math.min(1, mixed + Math.min(1.5, stir.speed) * dt * 0.22)
        stir.pose(spoon, bowlRadiusAt(level), level - 0.2)
        smooth.set(mixed)
        host.sound.update(0, stir.speed, 0.5, time)
        if (mixed >= 1) {
          at = 4
          host.sound.quiet()
          const r = batterScore(filled[0], filled[1], filled[2])
          host.finish(r.score, r.fault)
        }
      }
      // Flour sits white and lumpy on top until the syrup is worked through.
      goo.update(dt, { radius: bowlRadiusAt(level), level, thick: 0.45, cook: at >= 3 ? 0.25 + mixed * 0.75 : filled[2] * 0.3, lumps: at >= 3 ? (1 - mixed) * 0.8 : 0.5, time,
        sx: stir.pos.x, sz: stir.pos.y, vx: stir.vel.x, vz: stir.vel.y, dip: at >= 3 ? 1 : 0, pour: 0, px: 0, pz: 0 })
    },
  }
}

/** The wok of oil over its stove, shared by the pouring and frying steps. */
function wok(root: THREE.Group) {
  const stove = makeStove(0.85, 18, 1.3), kuali = makeKuali()
  kuali.position.y = KUALI_Y
  const oil = new THREE.Mesh(new THREE.CircleGeometry(OIL_R, 48), std('#c8871c', 0.05, { transparent: true, opacity: 0.55 }))
  oil.rotation.x = -Math.PI / 2; oil.position.y = OIL
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), std('#ffe6a8', 0.1, { transparent: true, opacity: 0.75 }), 46)
  bubbles.frustumCulled = false
  root.add(stove.root, kuali, oil, bubbles)
  const m = new THREE.Matrix4()
  return {
    /** Bubbles gather round the batter, faster and more of them the hotter the oil. */
    frame(time: number, temp: number, flame: number, radius: number) {
      stove.burn(flame * 1.4, time)
      const busy = Math.min(1, Math.max(0, (temp - 90) / 90))
      for (let i = 0; i < bubbles.count; i++) {
        const a = i * 2.4, life = (time * (1 + (i % 5) * 0.35) + i * 0.37) % 1
        const r = radius > 0 ? Math.min(OIL_R - 0.05, radius + 0.03 + (i % 4) * 0.05) : Math.sqrt((i + 0.5) / bubbles.count) * OIL_R * 0.9
        const size = i / bubbles.count < busy ? Math.sin(life * Math.PI) : 0
        bubbles.setMatrixAt(i, m.makeScale(size, size * 0.7, size).setPosition(Math.cos(a) * r, OIL + 0.01, Math.sin(a) * r))
      }
      bubbles.instanceMatrix.needsUpdate = true
    },
  }
}

const radiusOf = (size: number) => 0.3 + size * 0.75
const heatAt = (v: number) => (v - 40) / 190
const oilGauges = () => gauge(t().penyaram.heat, [heatAt(HEAT_GOOD[0]), heatAt(HEAT_GOOD[1])])

/** Get the oil hot, then hold still and pour one round puddle. */
function pour(host: StepHost, pan: Pan): Step {
  const s = t().penyaram, root = new THREE.Group(), pot = wok(root)
  const cake = makePenyaram(penyaramLook.now()!)
  const stream = new Strand(14, std('#7a3f14', 0.25))
  root.add(cake.root, stream.mesh)
  cake.root.position.y = OIL
  cake.root.visible = false

  const heat = oilGauges(), size = gauge(s.size, AMOUNT_GOOD)
  const flame = slider(s.flame, t().ui.levels, host.begin)
  host.gauges.append(heat.el, size.el)
  host.controls.replaceChildren(flame.el)

  let temp = 30, amount = 0, wobble = 0, angle = 0, holding = false, done = false
  let from: THREE.Vector3 | null = null
  function release() {
    holding = false
    if (done || amount < 0.15) return
    done = true
    Object.assign(pan, { size: amount, wobble, angle, temp, flame: flame.value })
    host.sound.plop()
    const r = pourScore(amount, wobble, temp)
    host.finish(r.score, r.fault)
  }

  return {
    root,
    label: s.stages[1],
    touch(x, y, phase) {
      if (done) return
      const p = host.kitchen.pointAt(x, y, OIL)
      if (phase === 'down') { holding = true; from = p }
      else if (phase === 'move' && holding && p && from) {
        const off = p.sub(from)
        if (off.length() > wobble) { wobble = off.length(); angle = Math.atan2(off.z, off.x) }
      } else if (phase === 'up') release()
    },
    key(k) { if (done) return; if (k === 'enter') { holding = true; wobble = Math.max(wobble, 0.15) } else if (!k && holding) release() },
    hint() {
      const h = s.hints
      if (amount > AMOUNT_GOOD[1]) return h.big
      if (holding) return h.steady
      if (flame.value === 0 && temp < HEAT_GOOD[0]) return h.flame
      return temp < HEAT_GOOD[0] ? h.heating : temp > HEAT_GOOD[1] ? h.tooHot : h.ready
    },
    frame(dt, time) {
      temp = heatOil(temp, flame.value, dt)
      if (holding && !done) { amount = Math.min(1, amount + dt * 0.36); if (amount >= 1) release() }
      cake.root.visible = amount > 0.02
      cake.shape(radiusOf(amount), wobble, angle)
      cake.cook(0, 0)
      if (holding && !done) {
        stream.mesh.visible = true
        stream.shape((u, o) => { o.set(0.1 * (1 - u), 2.3 + (OIL - 2.3) * u, 0); return 0.05 * (1 - u * 0.2) * (1 + 0.2 * Math.sin(u * 18 - time * 28)) })
      } else stream.mesh.visible = false
      pot.frame(time, temp, flame.value, amount > 0.02 ? radiusOf(amount) : 0)
      heat.set(heatAt(temp)); size.set(amount)
      host.sound.boil(Math.min(1, Math.max(0, (temp - 100) / 80)) * (amount > 0.02 ? 0.7 : 0.2))
    },
  }
}

/** Spoon hot oil over the middle until it puffs, and lift it out at dark golden. */
function frying(host: StepHost, pan: Pan): Step {
  const s = t().penyaram, root = new THREE.Group(), pot = wok(root)
  const cake = makePenyaram(penyaramLook.now()!), ladle = makeSpoon()
  const drop = new THREE.SphereGeometry(0.05, 8, 6), oily = std('#e0a02c', 0.08, { transparent: true, opacity: 0.85 })
  const drops = Array.from({ length: 7 }, () => { const d = new THREE.Mesh(drop, oily); d.visible = false; return d })
  root.add(cake.root, ladle, ...drops)
  cake.root.position.y = OIL

  const state: Fry = { temp: pan.temp, brown: 0, puff: 0 }
  const heat = oilGauges(), colour = gauge(s.colour, [BROWN_GOOD[0] / 1.2, BROWN_GOOD[1] / 1.2]), puff = gauge(s.puff, [0.85, 1])
  const flame = slider(s.flame, t().ui.levels, host.begin, Math.round(pan.flame * 20) * 5)
  let done = false, splashing = 0, clock = 0
  const lift = button(s.lift, () => {
    done = true
    host.sound.plop()
    const r = fryScore(state)
    host.finish(r.score, r.fault)
  })
  host.gauges.append(heat.el, colour.el, puff.el)
  host.controls.replaceChildren(flame.el, lift.el)

  function ladleOil() {
    if (done || splashing > 0) return
    splashing = 0.4
    host.begin()
    splash(state)
    host.sound.play('leaf')
  }

  return {
    root,
    label: s.stages[2],
    touch(_x, _y, phase) { if (phase === 'down') ladleOil() },
    key(k) { if (k === 'enter') ladleOil() },
    hint() {
      const h = s.hints
      if (state.temp > HEAT_GOOD[1] + 15) return h.tooHot
      if (state.brown > BROWN_GOOD[1]) return h.dark
      if (state.brown >= BROWN_GOOD[0]) return h.golden
      if (state.temp < 135) return h.heating
      return state.puff < 0.85 ? h.splash : h.wait
    },
    frame(dt, time) {
      if (!done) fry(state, dt, flame.value)
      clock += dt
      splashing = Math.max(0, splashing - dt)
      const swing = Math.sin((splashing / 0.4) * Math.PI)
      ladle.position.set(1.05 - swing * 0.75, OIL + 0.15 + swing * 0.55, 0.45 - swing * 0.35)
      ladle.rotation.set(-0.2, 0, -0.9 + swing * 0.7)
      drops.forEach((d, i) => {
        d.visible = splashing > 0.05 && splashing < 0.3
        const fall = 1 - splashing / 0.3
        d.position.set(Math.cos(i * 0.9) * 0.22, OIL + 0.75 - fall * (0.6 - (i % 3) * 0.08), Math.sin(i * 1.7) * 0.22)
      })
      cake.shape(radiusOf(pan.size), pan.wobble, pan.angle)
      cake.cook(state.brown, state.puff)
      // Lifts clear of the oil once taken out.
      cake.root.position.y += ((done ? OIL + 1 : OIL + (host.kitchen.calm ? 0 : Math.sin(clock * 3) * 0.008)) - cake.root.position.y) * Math.min(1, dt * 6)
      pot.frame(time, state.temp, flame.value, done ? 0 : radiusOf(pan.size))
      heat.set(heatAt(state.temp)); colour.set(state.brown / 1.2); puff.set(state.puff)
      lift.enable(!done && state.brown > 0.3)
      host.sound.boil(done ? 0.1 : Math.min(1, Math.max(0, (state.temp - 100) / 80)))
    },
  }
}

export const make: MakeDish = (host) => {
  const s = t().penyaram
  const pan: Pan = { size: 0.6, wobble: 0, angle: 0, temp: 170, flame: 0.65 }
  return steppedDish(host, {
    steps: [
      { name: s.steps[0], make: mix },
      { name: s.steps[1], make: (h) => pour(h, pan) },
      { name: s.steps[2], make: (h) => frying(h, pan) },
    ],
    verdicts: s.verdicts,
    keep() { const before = { ...pan }; return () => { Object.assign(pan, before) } },
    voiced: ['flat', 'lopsided', 'burnt'],
    judge(results) {
      const result = verdict(results, s.steps, s.verdicts)
      // These three have nenek's recording, so the voice has to match the line on screen.
      const voice = (['flat', 'lopsided', 'burnt'] as const).find((key) => s.verdicts[key][1] === result.nenek)
      return { ...result, voice }
    },
  })
}
