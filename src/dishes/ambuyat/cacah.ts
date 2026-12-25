import * as THREE from 'three'
import { button, gauge, row } from '../../hud.ts'
import { ambuyatLook } from '../../look.ts'
import { makeCacah, makeChilli, makePaintedMat, makePestle } from '../../models.ts'
import { AMOUNT_GOOD } from '../../rules.ts'
import type { Framing } from '../../kitchen.ts'
import { Stirrer } from '../../stirrer.ts'
import type { Step, StepHost } from '../../steps.ts'
import { t } from '../../text.ts'
import { Strand } from './goo.ts'
import { CHILLIES_GOOD, CHILLIES_MOST, cacahScore } from './recipe.ts'

export const CACAH_SCALE = 1.9
const STRIKES = 6
const CHILLI = 0.78
/** Close over the little bowl, so the pieces in it can be made out. */
export const BOWL_VIEW: Framing = { lookAt: new THREE.Vector3(0, 0.7, 0), fitWidth: 1.3, minDistance: 4.6, pitch: 47 }
const TOP = 0.36 * CACAH_SCALE
/** How much lower things lie in the bowl while it is still dry, before the tempoyak goes in. */
const DRY = 0.22 * CACAH_SCALE

/** Height of the bowl's inside at a distance from its middle, and of the surface once the tempoyak is in, both as Blender modelled them. */
const INSIDE = [[0, 0.1], [0.2, 0.128], [0.35, 0.165], [0.45, 0.222], [0.5, 0.29], [0.56, 0.43]], SURFACE = 0.318
function inside(r: number) {
  let i = 1
  while (i < INSIDE.length - 1 && r > INSIDE[i][0]) i++
  const [r0, y0] = INSIDE[i - 1], [r1, y1] = INSIDE[i]
  return y0 + (y1 - y0) * Math.min(1, Math.max(0, (r - r0) / (r1 - r0)))
}
/** The pounded pieces are modelled floating on the full bowl. This spreads them and, while it is dry, lays each bit on the bowl itself. */
function layer(mesh: THREE.Mesh) {
  mesh.geometry = mesh.geometry.clone()
  const at = mesh.geometry.attributes.position, full = at.array.slice()
  let was = ''
  return (spread: number, dry: number) => {
    const now = `${spread.toFixed(3)} ${dry.toFixed(3)}`
    if (now === was) return
    was = now
    for (let i = 0; i < at.count; i++) {
      const x = full[i * 3] * spread, z = full[i * 3 + 2] * spread
      at.setXYZ(i, x, full[i * 3 + 1] - dry * (SURFACE - 0.006 - inside(Math.hypot(x, z))), z)
    }
    at.needsUpdate = true
    mesh.geometry.computeBoundingSphere()
  }
}
/** The same, for something lying in the bowl of the scene. */
const floor = (r: number) => 0.05 + inside(r / CACAH_SCALE) * CACAH_SCALE

/** Drop in chillies, pound them with the shallot, work in the tempoyak, then squeeze the lime. */
export function cacahStep(host: StepHost): Step {
  const s = t().ambuyat, look = ambuyatLook.now()!, root = new THREE.Group()
  const cacah = makeCacah(look), pestle = makePestle(), stir = new Stirrer()
  cacah.root.scale.setScalar(CACAH_SCALE)
  cacah.root.position.y = 0.05
  for (const part of [cacah.sauce, cacah.paste, cacah.rings, cacah.shallot, cacah.lime]) part.visible = false
  const pieces = [cacah.rings, cacah.shallot].map((part) => layer(part as THREE.Mesh))
  let dry = 1
  pestle.visible = false
  const rest = cacah.lime.position.clone()
  const juice = new THREE.MeshStandardMaterial({ color: '#f4d64e', roughness: 0.1, transparent: true, opacity: 0.85 })
  const stream = new Strand(12, juice)
  const bead = new THREE.SphereGeometry(0.035, 8, 6)
  const drops = Array.from({ length: 9 }, () => { const d = new THREE.Mesh(bead, juice); d.visible = false; return d })
  const circle = new THREE.RingGeometry(0.82, 1, 32).rotateX(-Math.PI / 2)
  const ripples = Array.from({ length: 3 }, () => {
    const r = new THREE.Mesh(circle, new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, depthWrite: false }))
    r.visible = false
    return r
  })
  // Bits of skin and seed that jump with each strike.
  const bit = new THREE.BoxGeometry(0.07, 0.03, 0.05)
  const bits = Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.Mesh(bit, new THREE.MeshStandardMaterial({ color: i % 4 ? '#c3200e' : '#ecd49a', roughness: 0.3 }))
    m.visible = false
    return m
  })
  let burst = 0, clock = 0, turned = 0
  root.add(makePaintedMat(look), cacah.root, pestle, stream.mesh, ...drops, ...ripples, ...bits)

  let phase: 'chilli' | 'pound' | 'mix' | 'lime' | 'done' = 'chilli'
  let strikes = 0, striking = 0, mixed = 0, lime = 0, holding = false, keys = 0
  const whole: THREE.Object3D[] = []

  const spice = gauge(s.spice, [CHILLIES_GOOD[0] / CHILLIES_MOST, CHILLIES_GOOD[1] / CHILLIES_MOST])
  const work = gauge(s.mixed, [0.95, 1]), sour = gauge(s.lime, AMOUNT_GOOD)
  const add = button(s.addChilli, () => {
    host.begin()
    if (whole.length >= CHILLIES_MOST) return
    const c = makeChilli(look), a = whole.length * 2.4, r = 0.12 + (whole.length % 3) * 0.13
    c.position.set(Math.cos(a) * r, 2.6, Math.sin(a) * r)
    c.rotation.y = a * 1.7
    whole.push(c); root.add(c)
    host.sound.play('tick')
  })
  const pound = button(s.pound, () => { phase = 'pound'; host.gauges.querySelector('.gauge')!.replaceWith(work.el); host.controls.replaceChildren() }, false)
  host.gauges.append(spice.el)
  host.controls.replaceChildren(row(add.el, pound.el))

  function strike() {
    if (striking > 0) return
    striking = 0.22
    strikes++
    host.sound.play('tick')
    navigator.vibrate?.(12)
    cacah.rings.visible = cacah.shallot.visible = true
    burst = 0.35
    whole.forEach((c, i) => { c.visible = i >= Math.ceil((whole.length * strikes) / (STRIKES - 1)) })
    if (strikes < STRIKES) return
    phase = 'mix'
    for (const c of whole) c.visible = false
    cacah.sauce.visible = cacah.paste.visible = true
    host.sound.plop()
  }
  function finish() {
    if (phase !== 'lime' || lime < 0.15) return
    phase = 'done'
    const r = cacahScore(whole.length, lime)
    host.finish(r.score, r.fault)
  }

  return {
    root,
    framing: BOWL_VIEW,
    label: s.stages[0],
    touch(x, y, at) {
      if (phase === 'pound' && at === 'down') strike()
      else if (phase === 'mix' && at !== 'up') stir.aim(host.kitchen.pointAt(x, y, TOP), 0.55 * CACAH_SCALE)
      else if (phase === 'lime') {
        if (at === 'down') holding = true
        else if (at === 'up') { holding = false; finish() }
      }
    },
    key(k) {
      keys = k === 'right' ? 1 : k === 'left' ? -1 : 0
      if (phase === 'pound' && k === 'enter') strike()
      else if (phase === 'lime') {
        if (k === 'enter') holding = true
        else if (!k && holding) { holding = false; finish() }
      }
    },
    hint() {
      const h = s.hints, n = whole.length
      if (phase === 'chilli') return n === 0 ? h.chilli : n < CHILLIES_GOOD[0] ? h.chilliMore : n <= CHILLIES_GOOD[1] ? h.chilliEnough : h.chilliMuch
      if (phase === 'pound') return h.pound
      if (phase === 'mix') return h.mix
      return lime > AMOUNT_GOOD[1] ? h.limeMuch : h.lime
    },
    frame(dt) {
      pound.enable(whole.length > 0)
      add.enable(whole.length < CHILLIES_MOST)
      spice.set(whole.length / CHILLIES_MOST)
      // Whole chillies drop in, then break down with each strike.
      const squash = strikes / STRIKES
      whole.forEach((c, i) => {
        // High enough that the far end, up the side of the bowl, stays above it.
        c.position.y += (floor(Math.hypot(c.position.x, c.position.z) + 0.36) + (i % 3) * 0.03 - c.position.y) * Math.min(1, dt * 9)
        c.scale.set(CHILLI, CHILLI * (1 - squash * 0.5), CHILLI * (1 + squash * 0.5))
      })
      burst = Math.max(0, burst - dt)
      bits.forEach((b, i) => {
        b.visible = burst > 0
        const p = 1 - burst / 0.35, a = i * 2.1 + strikes, r = 0.15 + p * (0.35 + (i % 3) * 0.12)
        b.position.set(Math.cos(a) * r, floor(r) + 0.03 + Math.sin(p * Math.PI) * (0.25 + (i % 4) * 0.08), Math.sin(a) * r)
        b.rotation.set(p * 7 + i, i, p * 5)
      })

      // The pounded pieces rise with the tempoyak.
      dry += ((phase === 'chilli' || phase === 'pound' ? 1 : 0) - dry) * Math.min(1, dt * 5)
      pieces[0](0.45 + squash * 0.55, dry)
      pieces[1](0.6 + squash * 0.4, dry)

      striking = Math.max(0, striking - dt)
      pestle.visible = phase === 'pound' || phase === 'mix'
      if (phase === 'pound') {
        pestle.position.set(0.15, TOP - DRY + 0.4 - Math.sin((striking / 0.22) * Math.PI) * 0.36, 0.1)
        pestle.rotation.z = -0.3
        work.set(squash)
      }
      if (phase === 'mix') {
        if (keys) stir.turn(keys * 7 * dt)
        stir.move(dt, 0.5)
        mixed = Math.min(1, mixed + Math.min(1.5, stir.speed) * dt * 0.4)
        stir.pose(pestle, 0.55 * CACAH_SCALE, TOP - 0.1)
        cacah.paste.material.opacity = 1 - mixed
        cacah.sauce.rotation.y += stir.speed * dt * 3
        cacah.rings.rotation.y += stir.speed * dt * 3
        cacah.shallot.rotation.y += stir.speed * dt * 3
        work.set(mixed)
        host.sound.update(0, stir.speed * 0.6, 0.6, 0)
        if (mixed >= 1) {
          phase = 'lime'
          cacah.paste.visible = false
          cacah.lime.visible = true
          work.el.replaceWith(sour.el)
          host.sound.update(0, 0, 0, 0)
        }
      }
      if (phase === 'lime') {
        if (holding) { lime = Math.min(1, lime + dt * 0.42); if (lime >= 1) { holding = false; finish() } }
        sour.set(lime)
      }
      // The lime hovers cut side up, turns over while squeezed, then settles on top as the garnish.
      const squeeze = holding && phase === 'lime' ? 1 : 0, over = phase === 'lime'
      const ease = Math.min(1, dt * 8)
      clock += dt
      turned += (squeeze - turned) * ease
      const lime3 = cacah.lime
      lime3.position.x += ((over ? 0 : rest.x) - lime3.position.x) * ease
      lime3.position.z += ((over ? 0 : rest.z) - lime3.position.z) * ease
      lime3.position.y += ((over ? rest.y + 0.45 : rest.y) - lime3.position.y) * ease
      const throb = squeeze * Math.sin(clock * 14) * 0.05
      lime3.rotation.x = turned * 2
      lime3.rotation.z = turned * 0.35
      lime3.scale.set((over ? 1.25 : 1) - turned * 0.3 - throb, (over ? 1.25 : 1) + turned * 0.1, (over ? 1.25 : 1) + turned * 0.05 + throb)
      const from = 0.05 + lime3.position.y * CACAH_SCALE - 0.22, pouring = turned > 0.6 && over
      if (pouring) stream.shape((u, o) => { o.set(Math.sin(u * 9 - clock * 20) * 0.008, from + (TOP - from) * u, 0); return 0.03 * (1 - u * 0.4) * (1 + 0.35 * Math.sin(u * 16 - clock * 30)) })
      else stream.mesh.visible = false
      drops.forEach((d, i) => {
        const p = (clock * 1.8 + i / drops.length) % 1
        d.visible = pouring
        d.position.set(Math.cos(i * 2.3) * (0.05 + (i % 3) * 0.06), from + (TOP - from) * p * p, Math.sin(i * 2.3) * (0.05 + (i % 3) * 0.06))
      })
      ripples.forEach((r, i) => {
        const p = (clock * 1.3 + i / ripples.length) % 1
        r.visible = pouring
        r.position.y = TOP + 0.03
        r.scale.setScalar(0.08 + p * 0.55)
        r.material.opacity = (1 - p) * 0.55
      })
    },
  }
}
