import * as THREE from 'three'
import type { Kitchen } from '../../kitchen.ts'
import { bowlRadiusAt, makeBowl, makeKettle, makeSides, makeSpoon, softDot } from '../../models.ts'
import { GooSurface, Strand } from './goo.ts'
import { KETTLE_CAPACITY, thickness, type Goo } from './sim.ts'

const LIFT_SECONDS = 2.6
const POUR_AT = new THREE.Vector2(-0.3, -0.42) // in bowl units
const levelFor = (water: number) => 0.4 + (water / KETTLE_CAPACITY) * 0.5

export class AmbuyatScene {
  readonly root = new THREE.Group()
  private goo = new GooSurface()
  private spoon = makeSpoon()
  private kettle = makeKettle()
  private stream: Strand
  private strands: Strand[]
  private blob: THREE.Mesh
  private steam: THREE.Sprite[] = []
  private drops: { mesh: THREE.Mesh; v: THREE.Vector3 }[] = []
  private pos = new THREE.Vector2(0.35, 0.3)
  private vel = new THREE.Vector2()
  private target = new THREE.Vector2(0.35, 0.3)
  private level = levelFor(0)
  private pourShown = 0
  private liftTime = -1

  constructor(private kitchen: Kitchen) {
    const sides = makeSides(); sides.position.set(1.55, 0, -2.35)
    const wet = new THREE.MeshStandardMaterial({ color: '#e6f4f2', roughness: 0.08, transparent: true, opacity: 0.6 })
    const sticky = new THREE.MeshStandardMaterial({ color: '#cfc2a4', roughness: 0.14, transparent: true, opacity: 0.86 })
    this.stream = new Strand(16, wet)
    this.strands = [0, 1, 2, 3].map(() => new Strand(22, sticky))
    this.blob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), sticky)
    this.blob.visible = false
    this.root.add(makeBowl(), sides, this.goo.mesh, this.spoon, this.kettle, this.stream.mesh, ...this.strands.map((s) => s.mesh), this.blob)

    const dropGeo = new THREE.SphereGeometry(0.045, 8, 6)
    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(dropGeo, sticky); mesh.visible = false
      this.drops.push({ mesh, v: new THREE.Vector3() }); this.root.add(mesh)
    }
    if (!kitchen.calm) {
      const map = softDot()
      for (let i = 0; i < 9; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }))
        this.steam.push(s); this.root.add(s)
      }
    }
  }

  /** Point the spoon at a screen position. */
  aim(x: number, y: number) {
    const hit = this.kitchen.pointAt(x, y, this.level)
    if (!hit) return
    const r = bowlRadiusAt(this.level)
    this.target.set(hit.x / r, hit.z / r).clampLength(0, 0.76)
  }

  /** Keyboard stirring: walk the spoon round the bowl. */
  turn(radians: number) {
    const a = this.target.angle() + radians
    this.target.set(Math.cos(a), Math.sin(a)).multiplyScalar(0.55)
  }

  /** Returns the spoon's speed in bowl units a second. */
  moveSpoon(dt: number, thick: number) {
    if (this.liftTime >= 0) { this.vel.multiplyScalar(Math.exp(-dt * 6)); return 0 }
    // Thick goo drags on the spoon, so it trails the finger more.
    const k = 420 - thick * 330
    const c = 2 * Math.sqrt(k) * (0.85 + thick * 0.35)
    this.vel.x += ((this.target.x - this.pos.x) * k - this.vel.x * c) * dt
    this.vel.y += ((this.target.y - this.pos.y) * k - this.vel.y * c) * dt
    this.pos.addScaledVector(this.vel, dt)
    if (this.pos.length() > 0.8) this.pos.setLength(0.8)
    return this.vel.length()
  }

  lift() { this.liftTime = 0; this.pos.lerp(new THREE.Vector2(0, 0), 0.35) }

  reset() {
    this.liftTime = -1
    this.blob.visible = false
    for (const s of this.strands) s.mesh.visible = false
    for (const d of this.drops) d.mesh.visible = false
    this.vel.set(0, 0)
    this.goo.reset()
  }

  /** Moves everything on by one frame. Returns true once the lift animation has played out. */
  update(dt: number, time: number, g: Goo, pour: number, tooFast: boolean) {
    const calm = this.kitchen.calm
    const thick = thickness(g)
    this.level += (levelFor(g.water) - this.level) * Math.min(1, dt * 5)
    const R = bowlRadiusAt(this.level)
    const lifting = this.liftTime >= 0
    if (lifting) this.liftTime += dt
    const up = lifting ? THREE.MathUtils.smoothstep(this.liftTime, 0, 1.5) : 0

    this.pourShown += (pour - this.pourShown) * Math.min(1, dt * 6)
    const flowing = this.pourShown > 0.02
    this.goo.update(dt, {
      radius: R, level: this.level, thick, cook: g.cook, lumps: g.lumps,
      sx: this.pos.x, sz: this.pos.y, vx: this.vel.x, vz: this.vel.y,
      dip: 1 - Math.min(1, up * 4), pour: flowing ? this.pourShown : 0, px: POUR_AT.x, pz: POUR_AT.y,
    })

    const x = this.pos.x * R, z = this.pos.y * R
    const tipY = this.level - 0.2 + up * 1.75
    this.spoon.position.set(x, tipY, z)
    this.spoon.rotation.set(-0.12 + this.vel.y * 0.03, Math.atan2(this.vel.x, this.vel.y) * 0.15, -0.42 - this.vel.x * 0.03)

    this.kettle.position.set(POUR_AT.x * R - 0.05, 2.35, POUR_AT.y * R)
    this.kettle.rotation.z = -0.05 - this.pourShown * 0.5
    if (flowing) {
      const w = 0.025 + this.pourShown * 0.05
      const top = this.kettle.position
      this.stream.shape((t, o) => {
        const wob = calm ? 0 : Math.sin(time * 24 + t * 9) * 0.008 * t
        o.set(top.x + 0.1 * Math.sqrt(t) + wob, top.y + (this.level - top.y) * t, top.z)
        return w * (1 - t * 0.35) * (1 + 0.15 * Math.sin(t * 22 - time * 30))
      })
    } else this.stream.mesh.visible = false

    if (lifting) this.stretch(x, tipY, z, up, thick)
    if (tooFast && Math.random() < dt * 22) this.splash(x, z)
    for (const d of this.drops) if (d.mesh.visible) {
      d.v.y -= 9 * dt
      d.mesh.position.addScaledVector(d.v, dt)
      if (d.mesh.position.y < 0.03) d.mesh.visible = false
    }
    this.steam.forEach((s, i) => {
      const p = (time * 0.22 + i / this.steam.length) % 1
      s.position.set(Math.sin(i * 2.4 + time * 0.4) * 0.8, this.level + 0.2 + p * 2, Math.cos(i * 1.7) * 0.6)
      s.scale.setScalar(0.5 + p * 1.2)
      s.material.opacity = Math.sin(p * Math.PI) * 0.2 * THREE.MathUtils.smoothstep(g.temp, 40, 75)
    })
    return this.liftTime > LIFT_SECONDS
  }

  /** Thick goo stretches in long ropes. Thin goo snaps and drips. */
  private stretch(x: number, tipY: number, z: number, up: number, thick: number) {
    const late = Math.max(0, this.liftTime - 0.5)
    this.blob.visible = thick > 0.25
    this.blob.position.set(x + 0.03, tipY + 0.1, z)
    this.blob.scale.set(0.95, 1.15 + up * 0.2, 0.6).multiplyScalar(0.5 + thick * 0.55)
    this.strands.forEach((s, i) => {
      const main = i === 0
      const waist = (main ? 0.15 : 0.035) * thick - late * (0.16 - thick * 0.135) * (main ? 0.6 : 0.35)
      if (waist <= 0.004) { s.mesh.visible = false; return }
      const a = i * 2.1
      const fx = main ? 0 : Math.cos(a) * 0.5 * up, fz = main ? 0 : Math.sin(a) * 0.3 * up
      const sway = this.kitchen.calm ? 0 : Math.sin(this.liftTime * 5 + i) * 0.05 * up
      s.shape((t, o) => {
        o.set(x + fx * t * t + sway * Math.sin(t * Math.PI), tipY + (this.level - 0.03 - tipY) * t, z + fz * t * t)
        const flare = Math.pow(Math.abs(t * 2 - 1), 5)
        return waist * (1 + flare * (main ? 1.5 + t * 2 : 1.4))
      })
    })
  }

  private splash(x: number, z: number) {
    const d = this.drops.find((v) => !v.mesh.visible)
    if (!d) return
    d.mesh.visible = true
    d.mesh.position.set(x, this.level + 0.1, z)
    d.v.set(this.vel.x * 0.35 + (Math.random() - 0.5) * 2, 2.6 + Math.random() * 1.6, this.vel.y * 0.35 + (Math.random() - 0.5) * 2)
  }
}
