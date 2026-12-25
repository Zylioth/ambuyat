import * as THREE from 'three'
import type { MakeDish } from '../../dish.ts'
import { button, gauge, row } from '../../hud.ts'
import { panggangLook } from '../../look.ts'
import { FILLING_COLOUR, makeEnamelPlate, makePaintedPanggang, makePaintedRoll, makeStove, softDot } from '../../models.ts'
import { AMOUNT_GOOD, amountScore } from '../../rules.ts'
import { Swipe, steppedDish, verdict, type Step, type StepHost } from '../../steps.ts'
import { t } from '../../text.ts'
import { CHAR_GOOD, COALS_GOOD, SLOTS, fan, flip, heatAt, move, newGrill, score, step as cook, type Roll } from './sim.ts'

type Filling = keyof typeof FILLING_COLOUR
const std = (color: string, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })

/** Slide the banana leaf over the flame until all of it turns glossy and soft. */
function soften(host: StepHost): Step {
  const s = t().panggang, root = new THREE.Group()
  const LONG = 2.6, PARTS = 26, SOFT = [0.6, 1.1] as const
  const stove = makeStove(0.42, 9)
  const geo = new THREE.PlaneGeometry(LONG, 1.05, PARTS, 6)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, colour = new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3)
  geo.setAttribute('color', colour)
  const skin = std('#ffffff', 0.8, { map: panggangLook.now()!.leaf, vertexColors: true, side: THREE.DoubleSide })
  const leaf = new THREE.Mesh(geo, skin)
  leaf.castShadow = true
  root.add(stove.root, leaf)

  const warmth = new Float32Array(PARTS + 1)
  const raw = new THREE.Color('#7fa36a'), soft = new THREE.Color('#2f7d24'), burnt = new THREE.Color('#3a2412'), c = new THREE.Color()
  const softBar = gauge(s.soft, [0.75, 1]), scorch = gauge(s.scorch, [0, 0.1])
  host.gauges.replaceChildren(softBar.el, scorch.el)
  const good = () => warmth.reduce((n, w) => n + (w >= SOFT[0] && w <= SOFT[1] ? 1 : 0), 0) / warmth.length
  const over = () => warmth.reduce((n, w) => n + (w > SOFT[1] ? 1 : 0), 0) / warmth.length
  const ready = button(s.leafDone, () => host.finish(good(), over() > 0.2 ? 'scorched' : 'torn'))
  host.controls.replaceChildren(ready.el)

  const FAR = 1.95
  let x = FAR, target = FAR, grab: number | null = null, drift = 0
  return {
    root, label: s.stages[0],
    touch(px, py, phase) {
      const p = host.kitchen.pointAt(px, py, 0.85)
      if (phase === 'up' || !p) { grab = null; return }
      if (phase === 'down') grab = p.x - target
      if (grab !== null) target = Math.max(-FAR, Math.min(FAR, p.x - grab))
    },
    key(k) { drift = k === 'left' ? -1 : k === 'right' ? 1 : 0 },
    hint: () => (over() > 0.12 ? s.hints.leafHot : good() > 0.85 ? s.hints.leafReady : s.hints.leaf),
    frame(dt, time) {
      target = Math.max(-FAR, Math.min(FAR, target + drift * dt * 0.9))
      x += (target - x) * Math.min(1, dt * 14)
      leaf.position.set(x, 0.85, 0)
      stove.burn(0.95, time)
      for (let i = 0; i <= PARTS; i++) {
        const at = x + (i / PARTS - 0.5) * LONG
        warmth[i] = Math.min(1.5, warmth[i] + Math.exp(-at * at * 9) * 0.6 * dt)
      }
      for (let k = 0; k < pos.count; k++) {
        const i = k % (PARTS + 1), w = warmth[i], zed = pos.getZ(k)
        c.copy(raw).lerp(soft, Math.min(1, w / 0.8))
        if (w > 1) c.lerp(burnt, Math.min(1, (w - 1) / 0.3))
        colour.setXYZ(k, c.r, c.g, c.b)
        // Soft leaf sags at the edges, stiff leaf stays flat.
        pos.setY(k, -Math.min(1, w) * zed * zed * 0.55 + (host.kitchen.calm ? 0 : Math.sin(time * 3 + i * 0.5) * 0.012))
      }
      pos.needsUpdate = colour.needsUpdate = true
      geo.computeVertexNormals()
      skin.roughness = 0.85 - Math.min(1, good()) * 0.5
      softBar.set(warmth.reduce((n, w) => n + Math.min(1, w / SOFT[0]), 0) / warmth.length)
      scorch.set(over())
      ready.enable(good() + over() > 0.5)
      host.sound.sizzle(0.12)
    },
  }
}

/** Hold to add filling, swipe up to roll, then tap both ends to pin. */
function roll(host: StepHost, filling: Filling): Step {
  const s = t().panggang, root = new THREE.Group(), Y = 0.07, look = panggangLook.now()!
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.7), std('#4f9a34', 0.4, { map: look.leaf, side: THREE.DoubleSide }))
  leaf.rotation.x = -Math.PI / 2
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.13, 0.95), std('#ffffff', 0.5, { map: look.rice }))
  const line = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 1.3, 6, 14), std(FILLING_COLOUR[filling], 0.6, { map: look.filling, bumpMap: look.filling, bumpScale: 3 }))
  line.rotation.z = Math.PI / 2
  const log = makePaintedRoll(look)
  log.root.rotation.y = Math.PI / 2; log.root.visible = false
  for (const p of log.picks) p.visible = false
  root.add(leaf, slab, line, log.root)
  for (const m of [leaf, slab, line]) { m.castShadow = true; m.receiveShadow = true }

  const amountBar = gauge(s.filling, AMOUNT_GOOD)
  host.gauges.replaceChildren(amountBar.el); host.controls.replaceChildren()
  let amount = 0, holding = false, swipe: Swipe | null = null, pinned = 0, wait = 0
  const rings = [-1, 1].map((side) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.25, 28), new THREE.MeshBasicMaterial({ color: '#c23524', depthTest: false, transparent: true }))
    r.rotation.x = -Math.PI / 2; r.position.set(side * 0.7, 0.5, -0.3); r.renderOrder = 10; r.visible = false
    root.add(r)
    return r
  })
  const release = () => {
    holding = false
    if (amount < 0.3 || swipe) return
    swipe = new Swipe(host, new THREE.Vector3(0, 0.3, 0.85), new THREE.Vector3(0, 0.3, -0.75))
    root.add(swipe.root)
  }
  const pin = (i: number) => {
    if (!rings[i].visible) return
    rings[i].visible = false; log.picks[i].visible = true
    navigator.vibrate?.(10); host.sound.play('tick')
    if (++pinned === 2) wait = 0.35
  }
  return {
    root, label: s.stages[1],
    touch(x, y, phase) {
      if (swipe?.done) {
        const p = phase === 'down' && host.kitchen.pointAt(x, y, 0.5)
        if (p) rings.forEach((r, i) => { if (p.distanceTo(r.position) < 0.45) pin(i) })
      } else if (swipe) swipe.touch(x, y, phase)
      else if (phase === 'down') holding = true
      else if (phase === 'up') release()
    },
    key(k) {
      if (k === 'enter') { if (!swipe) holding = true; else if (!swipe.done) swipe.auto(); else pin(rings[0].visible ? 0 : 1) }
      else if (!k && holding) release()
    },
    hint: () => (!swipe ? (amount > AMOUNT_GOOD[1] ? s.hints.fillFull : s.hints.fill) : !swipe.done ? s.hints.roll : s.hints.pin),
    frame(dt, time) {
      if (holding) amount = Math.min(1, amount + dt * 0.38)
      if (holding && amount >= 1) release()
      amountBar.set(amount)
      host.sound.sizzle(0)
      swipe?.frame(dt, time)
      const p = swipe?.progress ?? 0
      line.visible = amount > 0.02 && p < 0.35
      line.scale.set(0.35 + amount * 1.1, Math.min(1, amount * 2.2), 0.35 + amount * 1.1)
      line.position.set(0, Y + 0.12, 0)
      slab.visible = p < 0.97
      slab.scale.z = Math.max(0.02, 1 - p); slab.position.set(0, Y + 0.06, -0.475 * p)
      leaf.scale.y = Math.max(0.02, 1 - p); leaf.position.set(0, Y - 0.01, -0.85 * p)
      log.root.visible = p > 0.08
      log.root.scale.setScalar(0.55 + p * 0.65); log.root.position.set(0, Y + 0.08 + p * 0.16, 0.5 - p * 0.8)
      log.spin.rotation.y = -p * 7
      if (swipe?.done && !pinned && !rings[0].visible && !wait) rings.forEach((r) => { r.visible = true })
      if (wait && (wait -= dt) <= 0) { wait = 9; host.finish(amountScore(amount) * 0.55 + swipe!.neatness * 0.45, amount > AMOUNT_GOOD[1] ? 'leaky' : 'loose') }
    },
  }
}

/** Five rolls over charcoal: tap to turn, drag to move, drag down to the plate to serve. */
function grill(host: StepHost): Step {
  const s = t().panggang, root = new THREE.Group(), state = newGrill(), TOP = 0.62, BACK = -0.75, PLATE = 1.25
  const xOf = (slot: number) => (slot - (SLOTS - 1) / 2) * 0.55

  const box = std('#5b5f63', 0.55, { metalness: 0.4 })
  for (const [w, d, x, z] of [[3.1, 0.08, 0, BACK - 0.75], [3.1, 0.08, 0, BACK + 0.75], [0.08, 1.5, -1.55, BACK], [0.08, 1.5, 1.55, BACK]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, d), box)
    wall.position.set(x, 0.21, z); wall.castShadow = true; root.add(wall)
  }
  const coal = std('#241a16', 0.95, { emissive: '#ff4a10', emissiveIntensity: 1 })
  const coals = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), coal, 90)
  const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3()
  for (let i = 0; i < 90; i++) {
    v.set((Math.random() - 0.5) * 2.9, 0.12 + Math.random() * 0.14, BACK + (Math.random() - 0.5) * 1.35)
    coals.setMatrixAt(i, m.compose(v, q.setFromEuler(e.set(Math.random() * 3, Math.random() * 3, 0)), one.setScalar(0.7 + Math.random() * 0.6)))
    const hot = 1 - Math.abs(v.x) / 2.4
    coals.setColorAt(i, new THREE.Color(hot, hot, hot))
  }
  const bars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 3.1, 6), box, 9)
  for (let i = 0; i < 9; i++) bars.setMatrixAt(i, m.compose(v.set(0, 0.43, BACK - 0.64 + i * 0.16), q.setFromEuler(e.set(0, 0, Math.PI / 2)), one.setScalar(1)))
  const glow = new THREE.PointLight('#ff6a20', 4, 4); glow.position.set(0, 0.5, BACK)
  const plate = makeEnamelPlate()
  plate.scale.set(1.55, 1, 0.85); plate.position.set(0, 0.04, PLATE)
  root.add(coals, bars, glow, plate)

  const dot = softDot()
  const views = state.rolls.map((r) => {
    const view = makePaintedRoll(panggangLook.now()!)
    const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#d8d0c8', transparent: true, opacity: 0, depthWrite: false }))
    root.add(view.root, smoke)
    view.root.position.set(xOf(r.slot), TOP, BACK)
    return { ...view, smoke, turn: 0, r }
  })
  const pickRing = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 28), new THREE.MeshBasicMaterial({ color: '#fff3dc', depthTest: false, transparent: true }))
  pickRing.rotation.x = -Math.PI / 2; pickRing.renderOrder = 10; pickRing.visible = false
  root.add(pickRing)

  const coalBar = gauge(s.coals, COALS_GOOD), charBar = gauge(s.char, [CHAR_GOOD[0] / 1.2, CHAR_GOOD[1] / 1.2])
  host.gauges.replaceChildren(coalBar.el, charBar.el)
  const blow = () => { fan(state); host.sound.play('fan'); gust = 1 }
  const doneAll = button(s.serveAll, () => state.rolls.forEach(serve), false)
  host.controls.replaceChildren(row(doneAll.el, button(s.fan, blow).el))

  let held: (typeof views)[number] | null = null, moved = 0, sx = 0, sy = 0, gust = 0, last: (typeof views)[number] = views[2], picked = 2, keys = false, ended = false
  const served: Roll[] = []
  function serve(r: Roll) { if (!r.served) { r.served = true; served.push(r); host.sound.play('tick') } }
  const turnOver = (view: (typeof views)[number]) => { flip(view.r); last = view; navigator.vibrate?.(8); host.sound.play('leaf') }
  const drag = new THREE.Vector3()

  return {
    root, label: s.stages[2],
    touch(x, y, phase) {
      const p = host.kitchen.pointAt(x, y, TOP)
      if (phase === 'down') {
        keys = false
        const hit = host.kitchen.pick(x, y, views.filter((o) => !o.r.served).map((o) => o.root))
        held = views.find((o) => o.root === hit) ?? null
        moved = 0; sx = x; sy = y
        if (held) last = held
      } else if (held && phase === 'move') moved = Math.max(moved, Math.hypot(x - sx, y - sy))
      else if (held && phase === 'up') {
        if (moved < 12) turnOver(held)
        else if (drag.z > 0.35) serve(held.r)
        else move(state, held.r, Math.max(0, Math.min(SLOTS - 1, Math.round(drag.x / 0.55 + (SLOTS - 1) / 2))))
        held = null
      }
      if (p) drag.copy(p)
    },
    key(k) {
      if (!k) return
      keys = true
      const at = () => views.find((o) => !o.r.served && o.r.slot === picked)
      if (k === 'left' || k === 'right') for (let i = 0; i < SLOTS; i++) { picked = (picked + (k === 'left' ? SLOTS - 1 : 1)) % SLOTS; if (at()) break }
      const view = at()
      if (view) last = view
      if (k === 'enter' && view) turnOver(view)
      if (k === 'down' && view) serve(view.r)
      if (k === 'up') blow()
    },
    hint() {
      const on = state.rolls.filter((r) => !r.served)
      if (on.some((r) => r.char[r.side] > CHAR_GOOD[1])) return s.hints.burning
      if (on.some((r) => r.char[r.side] >= CHAR_GOOD[0] && r.char[r.side ? 0 : 1] < CHAR_GOOD[0])) return s.hints.turn
      if (on.some((r) => r.char.every((c) => c >= CHAR_GOOD[0]))) return s.hints.serve
      if (state.coals < COALS_GOOD[0]) return s.hints.fan
      return s.hints.grill
    },
    frame(dt, time) {
      cook(state, dt)
      gust = Math.max(0, gust - dt * 2)
      const heat = state.coals
      coal.emissiveIntensity = heat * 2.2 + gust * 0.8 + (host.kitchen.calm ? 0 : Math.sin(time * 6) * 0.08)
      glow.intensity = heat * 6
      for (const o of views) {
        const lifted = o === held && moved >= 12, at = o.root.position
        const goal = lifted ? v.set(drag.x, TOP + 0.35, drag.z)
          : o.r.served ? v.set((served.indexOf(o.r) - 2) * 0.4, 0.32, PLATE) : v.set(xOf(o.r.slot), TOP, BACK)
        at.lerp(goal, Math.min(1, dt * (lifted ? 24 : 9)))
        o.turn += ((o.r.side ? Math.PI : 0) - o.turn) * Math.min(1, dt * 11)
        o.spin.rotation.y = o.turn
        if (!lifted && !o.r.served) at.y = TOP + Math.sin(o.turn) * 0.28
        o.paint(0, o.r.char[0]); o.paint(1, o.r.char[1])
        const hot = o.r.served ? 0 : Math.max(0, o.r.char[o.r.side] - 0.5)
        const puff = (time * 0.7 + o.r.slot * 0.37) % 1
        o.smoke.position.set(at.x + Math.sin(time * 2 + o.r.slot) * 0.05, at.y + 0.2 + puff * 0.9, at.z - 0.2)
        o.smoke.scale.setScalar(0.3 + puff * 0.6)
        o.smoke.material.opacity = Math.min(0.55, hot * 0.9) * Math.sin(puff * Math.PI)
        o.smoke.material.color.set(hot > CHAR_GOOD[1] - 0.5 ? '#4a4038' : '#d8d0c8')
      }
      pickRing.visible = keys && state.rolls.some((r) => !r.served && r.slot === picked)
      pickRing.position.set(xOf(picked), TOP + 0.3, BACK)
      coalBar.set(state.coals); charBar.set(last.r.char[last.r.side] / 1.2)
      host.sound.sizzle(state.rolls.reduce((n, r) => n + (r.served ? 0 : heatAt(r.slot, heat)), 0) / SLOTS)
      if (!ended && served.length === SLOTS) { ended = true; host.sound.sizzle(0); const r = score(state); host.finish(r.score, r.fault) }
    },
  }
}

export const make: MakeDish = (host) => {
  const s = t().panggang
  return steppedDish<Filling>(host, {
    question: s.question,
    choices: [{ id: 'udang', label: s.udang }, { id: 'daging', label: s.daging }],
    cover() { const plate = makePaintedPanggang(panggangLook.now()!); plate.scale.setScalar(1.75); plate.position.y = 0.04; return plate },
    steps: [{ name: s.steps[0], make: soften }, { name: s.steps[1], make: roll }, { name: s.steps[2], make: grill }],
    verdicts: s.verdicts,
    voiced: ['scorched'],
    judge(r) {
      const result = verdict(r, s.steps, s.verdicts)
      return { ...result, voice: result.nenek === s.verdicts.scorched[1] ? 'scorched' : undefined }
    },
  })
}
