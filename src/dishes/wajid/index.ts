import * as THREE from 'three'
import type { Key, MakeDish } from '../../dish.ts'
import { button, gauge, slider } from '../../hud.ts'
import { KUALI_Y, kualiRadiusAt, makeKuali, makePlate, makeSpoon, makeStove, makeWajidPlate, makeWajidRice, nyirik, parcelMaker } from '../../models.ts'
import { AMOUNT_GOOD, amountScore } from '../../rules.ts'
import { Swipe, steppedDish, verdict, type Step, type StepHost } from '../../steps.ts'
import { Stirrer } from '../../stirrer.ts'
import { t } from '../../text.ts'
import { GooSurface, type Palette } from '../ambuyat/goo.ts'
import { COLOUR_GOOD, HEAT_GOOD, caramelScore, coatSpeed, cook, newCaramel, type Rice } from './sim.ts'

const CARAMEL: Palette = { raw: [[0.86, 0.76, 0.58], [0.95, 0.9, 0.8]], done: [[0.55, 0.24, 0.05], [0.7, 0.36, 0.1]], deep: [0.2, 0.055, 0.012], alpha: 0.95 }
const turning = (k: Key | null) => (k === 'right' ? 1 : k === 'left' ? -1 : 0)

/** Coconut milk and sugar over a flame: keep it moving and stop at the right brown. */
function caramel(host: StepHost): Step {
  const s = t().wajid, root = new THREE.Group(), LEVEL = 0.4, R = kualiRadiusAt(LEVEL)
  const stove = makeStove(0.85, 18, 1.3), kuali = makeKuali(), goo = new GooSurface(CARAMEL), spoon = makeSpoon(), stir = new Stirrer()
  kuali.position.y = goo.mesh.position.y = KUALI_Y
  root.add(stove.root, kuali, goo.mesh, spoon)

  const c = newCaramel()
  const heatAt = (v: number) => (v - 40) / 145
  const heat = gauge(s.heat, [heatAt(HEAT_GOOD[0]), heatAt(HEAT_GOOD[1])]), colour = gauge(s.colour, [COLOUR_GOOD[0] / 1.2, COLOUR_GOOD[1] / 1.2])
  const flame = slider(s.flame, t().ui.levels, host.begin)
  const add = button(s.addRice, () => { const r = caramelScore(c); host.finish(r.score, r.fault) })
  host.gauges.replaceChildren(heat.el, colour.el); host.controls.replaceChildren(flame.el, add.el)
  let keys = 0, buzz = 0
  return {
    root, label: s.stages[0],
    touch(x, y, phase) { if (phase !== 'up') stir.aim(host.kitchen.pointAt(x, y, KUALI_Y + LEVEL), R) },
    key(k) { keys = turning(k) },
    hint() {
      const h = s.hints
      if (flame.value === 0 && c.brown < 0.05) return h.flame
      if (c.temp > 138) return h.tooHot
      if (c.brown > COLOUR_GOOD[1]) return h.dark
      if (c.brown >= COLOUR_GOOD[0]) return h.brown
      if (c.temp > 90 && c.stir < 0.3) return h.stir
      return flame.value < 0.35 ? h.tooCool : h.cook
    },
    frame(dt, time) {
      if (keys) stir.turn(keys * 7 * dt)
      const thick = Math.min(0.85, c.brown)
      stir.move(dt, thick)
      cook(c, dt, flame.value, stir.speed)
      const boil = Math.max(0, Math.min(1, (c.temp - 80) / 45))
      goo.update(dt, {
        radius: R, level: LEVEL, thick, cook: c.brown, lumps: 0, boil, burn: c.burn, time,
        sx: stir.pos.x, sz: stir.pos.y, vx: stir.vel.x, vz: stir.vel.y, dip: 1, pour: 0, px: 0, pz: 0,
      })
      stir.pose(spoon, R, KUALI_Y + LEVEL - 0.2)
      stove.burn(flame.value * 1.4, time)
      if (thick > 0.5 && stir.speed > 0.3 && (buzz += dt) > 0.28) { buzz = 0; navigator.vibrate?.(8) }
      host.sound.update(0, stir.speed, thick, time); host.sound.sizzle(boil * 0.35)
      heat.set(heatAt(c.temp)); colour.set(c.brown / 1.2)
      add.enable(c.brown > 0.35)
    },
  }
}

/** Fold the rice through until every grain has turned from white to amber. */
function coat(host: StepHost, rice: Rice): Step {
  const s = t().wajid, root = new THREE.Group(), BASE = 0.34, R = kualiRadiusAt(BASE) * 0.93
  const fine = rice === 'jawa', COUNT = fine ? 1400 : 950
  const heapY = (r: number) => KUALI_Y + BASE + 0.24 * (1 - r * r)
  const kuali = makeKuali(), stove = makeStove(0.85, 18, 1.3), spoon = makeSpoon(), stir = new Stirrer()
  kuali.position.y = KUALI_Y
  const white = new THREE.Color('#f7efdc'), amber = new THREE.Color('#8a3d0c'), c = new THREE.Color()
  const base = new THREE.MeshStandardMaterial({ color: white, roughness: 0.6 })
  const heap = new THREE.Mesh(new THREE.LatheGeometry(Array.from({ length: 14 }, (_, i) => { const r = i / 13; return new THREE.Vector2(r * R * 1.04, heapY(r) - 0.02) }), 40), base)
  base.side = THREE.DoubleSide
  heap.receiveShadow = true
  const grain = new THREE.SphereGeometry(1, 6, 4)
  grain.scale(fine ? 0.05 : 0.066, fine ? 0.02 : 0.028, fine ? 0.02 : 0.03)
  const grains = new THREE.InstancedMesh(grain, new THREE.MeshStandardMaterial({ roughness: 0.35 }), COUNT)
  grains.frustumCulled = false
  root.add(stove.root, kuali, heap, grains, spoon)

  const px = new Float32Array(COUNT), pz = new Float32Array(COUNT), hx = new Float32Array(COUNT), hz = new Float32Array(COUNT), spin = new Float32Array(COUNT), done = new Float32Array(COUNT)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
  const put = (i: number) => {
    v.set(px[i] * R, heapY(Math.hypot(px[i], pz[i])) + (i % 5) * 0.006, pz[i] * R)
    grains.setMatrixAt(i, m.compose(v, q.setFromEuler(e.set(0, spin[i], ((i % 7) - 3) * 0.12)), one))
    grains.setColorAt(i, c.copy(white).lerp(amber, done[i]))
  }
  for (let i = 0; i < COUNT; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / COUNT)
    px[i] = hx[i] = Math.cos(a) * r; pz[i] = hz[i] = Math.sin(a) * r; spin[i] = Math.random() * 6.3
    put(i)
  }
  const bar = gauge(s.coated, [0.88, 1])
  const wrap = button(s.wrap, () => host.finish((covered - 0.35) / 0.53, 'patchy'))
  host.gauges.replaceChildren(bar.el); host.controls.replaceChildren(wrap.el)
  let covered = 0, clock = 0, keys = 0
  return {
    root, label: s.stages[1],
    touch(x, y, phase) { if (phase !== 'up') stir.aim(host.kitchen.pointAt(x, y, KUALI_Y + BASE + 0.15), R) },
    key(k) { keys = turning(k) },
    hint: () => (covered > 0.88 ? s.hints.coated : clock > 18 ? s.hints.stiff : s.hints.fold),
    frame(dt, time) {
      // Holding a key also drifts in and out, so the middle and rim both get mixed.
      if (keys) stir.turn(keys * 6 * dt, 0.42 + 0.34 * Math.sin(clock * 1.7))
      if (covered > 0 || stir.speed > 0.1) clock += dt
      stir.move(dt, 0.55 + covered * 0.35)
      const rate = coatSpeed(rice, clock) * Math.min(1.4, stir.speed) * dt
      let sum = 0
      for (let i = 0; i < COUNT; i++) {
        const dx = px[i] - stir.pos.x, dz = pz[i] - stir.pos.y, d2 = dx * dx + dz * dz
        // The heap slumps back behind the spoon, so the wok never shows a bare patch.
        const gone = Math.abs(hx[i] - px[i]) + Math.abs(hz[i] - pz[i]) > 0.004
        if (gone) { px[i] += (hx[i] - px[i]) * Math.min(1, dt * 2.5); pz[i] += (hz[i] - pz[i]) * Math.min(1, dt * 2.5) }
        if (d2 < 0.16 && stir.speed > 0.05) {
          const near = 1 - d2 / 0.16
          done[i] = Math.min(1, done[i] + rate * near * 3.4)
          px[i] += stir.vel.x * near * dt * 0.32 + dx * near * dt * 0.8; pz[i] += stir.vel.y * near * dt * 0.32 + dz * near * dt * 0.8
          const r = Math.hypot(px[i], pz[i])
          if (r > 1) { px[i] /= r; pz[i] /= r }
          spin[i] += near * dt * 5
          put(i)
        } else if (gone) put(i)
        sum += done[i]
      }
      grains.instanceMatrix.needsUpdate = true
      if (grains.instanceColor) grains.instanceColor.needsUpdate = true
      covered = sum / COUNT
      base.color.copy(white).lerp(amber, covered)
      stir.pose(spoon, R, heapY(stir.pos.length()) - 0.12)
      stove.burn(0.25, time)
      host.sound.update(0, stir.speed * 0.8, 0.8, time); host.sound.sizzle(0.05)
      bar.set(covered); wrap.enable(covered > 0.5)
      if (covered > 0.975) host.finish(1)
    },
  }
}

const PARCELS = 3
/** Hold to spoon rice, fold four sides, then push the pin through. Three times over. */
function wrap(host: StepHost): Step {
  const s = t().wajid, root = new THREE.Group(), Y = 0.09, L = 1.35, W = 0.6
  const plate = makePlate('#fff3dc'); plate.position.set(0, 0.04, -1.85)
  const mat = nyirik(), leaf = new THREE.Group(); leaf.position.y = Y
  const middle = new THREE.Mesh(new THREE.PlaneGeometry(L, W), mat); middle.rotation.x = -Math.PI / 2
  leaf.add(middle)
  // near, far, left, right
  const flaps = [0, 1, 2, 3].map((i) => {
    const hinge = new THREE.Group(), across = i < 2
    const geo = across ? new THREE.PlaneGeometry(L, 0.68, 8, 8) : new THREE.PlaneGeometry(0.72, W, 8, 8)
    if (!across) { // the leaf narrows towards its tips
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++) { const u = (p.getX(k) * (i === 2 ? -1 : 1) + 0.36) / 0.72; p.setY(k, p.getY(k) * Math.sqrt(1 - u * u * 0.9)) }
    }
    geo.rotateX(-Math.PI / 2)
    geo.translate(i === 2 ? -0.36 : i === 3 ? 0.36 : 0, 0, i === 0 ? 0.34 : i === 1 ? -0.34 : 0)
    hinge.position.set(i === 2 ? -L / 2 : i === 3 ? L / 2 : 0, 0.002 + i * 0.012, i === 0 ? W / 2 : i === 1 ? -W / 2 : 0)
    hinge.add(new THREE.Mesh(geo, mat))
    leaf.add(hinge)
    return hinge
  })
  leaf.traverse((o) => { o.castShadow = o.receiveShadow = true })
  const rice = makeWajidRice()
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.7, 6), new THREE.MeshStandardMaterial({ color: '#c79a55', roughness: 0.7 }))
  pin.rotation.z = Math.PI / 2
  root.add(plate, leaf, rice, pin)

  const paths: [number[], number[]][] = [[[0, 0.95], [0, -0.15]], [[0, -0.95], [0, 0.15]], [[-1.25, 0], [-0.25, 0]], [[1.25, 0], [0.25, 0]], [[-0.6, 0.05], [0.5, 0.05]]]
  const make = parcelMaker(), finished: { o: THREE.Object3D; to: THREE.Vector3 }[] = []
  const bar = gauge(s.rice, AMOUNT_GOOD)
  host.gauges.replaceChildren(bar.el); host.controls.replaceChildren()

  let amount = 0, holding = false, at = -1, swipe: Swipe | null = null, scores: number[] = [], neat: number[] = [], full = 0
  const next = () => {
    if (swipe) { neat.push(swipe.neatness); swipe.free(); swipe = null }
    if (++at < paths.length) {
      const [a, b] = paths[at]
      swipe = new Swipe(host, new THREE.Vector3(a[0], 0.3, a[1]), new THREE.Vector3(b[0], 0.3, b[1]))
      root.add(swipe.root)
      return
    }
    scores.push(amountScore(amount) * 0.4 + (neat.reduce((x, y) => x + y, 0) / neat.length) * 0.6)
    if (amount > AMOUNT_GOOD[1]) full++
    const o = make(), n = finished.length
    o.scale.setScalar(1.9); o.position.set(0, 0.2, 0)
    root.add(o)
    finished.push({ o, to: new THREE.Vector3((n - 1) * 0.42, 0.18, -1.85) })
    if (finished.length === PARCELS) host.finish(scores.reduce((x, y) => x + y, 0) / PARCELS, full ? 'burst' : 'loose')
    amount = 0; neat = []; at = -1
  }
  const release = () => { holding = false; if (at < 0 && amount >= 0.3) next() }
  return {
    root, label: s.stages[2],
    touch(x, y, phase) {
      if (finished.length === PARCELS) return
      if (swipe) swipe.touch(x, y, phase)
      else if (phase === 'down') holding = true
      else if (phase === 'up') release()
    },
    key(k) { if (k === 'enter') { if (swipe) swipe.auto(); else if (finished.length < PARCELS) holding = true } else if (!k && holding) release() },
    hint: () => (at < 0 ? (amount > AMOUNT_GOOD[1] ? s.hints.riceFull : s.hints.rice) : at < 4 ? s.hints.foldLeaf : s.hints.pin).replace('{n}', String(Math.min(PARCELS, finished.length + 1))),
    frame(dt, time) {
      if (holding && at < 0) { amount = Math.min(1, amount + dt * 0.42); if (amount >= 1) release() }
      swipe?.frame(dt, time)
      host.sound.update(0, 0, 0, time); host.sound.sizzle(0)
      const working = finished.length < PARCELS
      leaf.visible = working
      flaps.forEach((f, i) => {
        const p = at > i ? 1 : at === i ? swipe!.progress : 0, a = p * Math.PI * 0.84
        if (i < 2) f.rotation.x = i ? a : -a; else f.rotation.z = i === 2 ? -a : a
      })
      rice.visible = working && amount > 0.02
      const fat = 0.45 + amount * 0.95
      rice.scale.set(fat, 0.4 + Math.min(1, amount * 1.6) * 0.95, fat)
      rice.position.set(0, Y + 0.09 * fat, 0)
      pin.visible = at === 4
      if (at === 4) pin.position.set(-0.75 + swipe!.progress * 0.8, 0.36, 0.05)
      for (const { o, to } of finished) { o.position.lerp(to, Math.min(1, dt * 5)); o.scale.lerp(new THREE.Vector3(1.05, 1.05, 1.05), Math.min(1, dt * 5)); o.rotation.y += (1.35 - o.rotation.y) * Math.min(1, dt * 5) }
      bar.set(amount)
      if (swipe?.done) next()
    },
  }
}

export const make: MakeDish = (host) => {
  const s = t().wajid
  return steppedDish<Rice>(host, {
    question: s.question,
    choices: [{ id: 'pulut', label: s.pulut }, { id: 'jawa', label: s.jawa }],
    cover() { const plate = makeWajidPlate(); plate.scale.setScalar(1.75); plate.position.y = 0.04; return plate },
    steps: [{ name: s.steps[0], make: caramel }, { name: s.steps[1], make: coat }, { name: s.steps[2], make: wrap }],
    judge: (r) => verdict(r, s.steps, s.verdicts),
  })
}
