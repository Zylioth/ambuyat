import * as THREE from 'three'
import type { Kitchen } from '../../kitchen.ts'
import { ambuyatLook, gelMaterial } from '../../look.ts'
import { bowlRadiusAt, makeBowl, makeCandas, makeKettle, makePaintedMat, makePaintedSides, makeSpoon, softDot } from '../../models.ts'
import { Stirrer } from '../../stirrer.ts'
import { GooSurface, Strand } from './goo.ts'
import { KETTLE_CAPACITY, thickness, type Goo } from './sim.ts'

const LIFT_SECONDS = 2.6
const SWAP_SECONDS = 0.45
const POUR_AT = new THREE.Vector2(-0.3, -0.42) // in bowl units
const levelFor = (water: number) => 0.4 + (water / KETTLE_CAPACITY) * 0.5

export class AmbuyatScene {
  readonly root = new THREE.Group()
  private goo = new GooSurface()
  private spoon = makeSpoon()
  private kettle = makeKettle()
  private stream: Strand
  private strands: Strand[]
  private candas: ReturnType<typeof makeCandas>
  private steam: THREE.Sprite[] = []
  private drops: { mesh: THREE.Mesh; v: THREE.Vector3 }[] = []
  readonly stir = new Stirrer()
  private level = levelFor(0)
  private pourShown = 0
  private liftTime = -1
  /** How full the candas is while twirling a mouthful, 0 to 1. Null while the spoon is in the pot. */
  wound: number | null = null
  private spun = 0

  constructor(private kitchen: Kitchen) {
    const look = ambuyatLook.now()!
    const sides = makePaintedSides(look); sides.position.set(1.55, 0, -2.35)
    const wet = new THREE.MeshStandardMaterial({ color: '#e6f4f2', roughness: 0.08, transparent: true, opacity: 0.6 })
    const sticky = gelMaterial()
    this.stream = new Strand(16, wet)
    this.strands = [0, 1, 2, 3].map(() => new Strand(26, sticky, 16))
    this.candas = makeCandas(look)
    this.candas.root.visible = false
    this.root.add(makeBowl(look.bowl), makePaintedMat(look), sides, this.goo.mesh, this.spoon, this.kettle, this.stream.mesh, ...this.strands.map((s) => s.mesh), this.candas.root)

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
  aim(x: number, y: number) { this.stir.aim(this.kitchen.pointAt(x, y, this.level), bowlRadiusAt(this.level)) }

  moveSpoon(dt: number, thick: number) { if (this.liftTime >= 0) this.stir.rest(dt); else this.stir.move(dt, thick) }

  lift() { this.liftTime = 0; this.stir.pos.lerp(new THREE.Vector2(0, 0), 0.35) }

  /** Swaps the spoon and kettle for the candas, over a pot that is already cooked. */
  wind(g: Goo) {
    this.wound = 0
    this.level = levelFor(g.water)
    this.kettle.visible = false
  }

  reset() {
    this.liftTime = -1
    this.candas.root.visible = false
    for (const s of this.strands) s.mesh.visible = false
    for (const d of this.drops) d.mesh.visible = false
    this.stir.vel.set(0, 0)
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
    const up = lifting ? THREE.MathUtils.smoothstep(this.liftTime, SWAP_SECONDS + 0.35, 1.9) : 0
    // A mouthful you wound yourself stays low enough to watch.
    const rise = this.wound === null ? 1.75 : 1.2

    this.pourShown += (pour - this.pourShown) * Math.min(1, dt * 6)
    const flowing = this.pourShown > 0.02
    this.goo.update(dt, {
      radius: R, level: this.level, thick, cook: g.cook, lumps: g.lumps,
      sx: this.stir.pos.x, sz: this.stir.pos.y, vx: this.stir.vel.x, vz: this.stir.vel.y,
      dip: lifting ? 0 : 1, pour: flowing ? this.pourShown : 0, px: POUR_AT.x, pz: POUR_AT.y,
    })

    const x = this.stir.pos.x * R, z = this.stir.pos.y * R
    const tipY = this.level - 0.2 + up * rise
    // The spoon leaves and the candas comes in to wind up a mouthful.
    const swap = lifting ? THREE.MathUtils.smoothstep(this.liftTime, 0, SWAP_SECONDS) : 0
    this.stir.pose(this.spoon, R, tipY)
    this.spoon.position.x += swap * 2.6; this.spoon.position.y += swap * 2.2
    this.spoon.visible = swap < 1 && this.wound === null
    if (this.wound !== null && !lifting) {
      const { root, twirl } = this.candas
      if (!this.kitchen.calm) this.spun += this.stir.speed * dt * 7
      root.visible = true
      root.position.set(x, this.level - 0.1, z)
      root.rotation.set(0.1, this.spun, 0)
      this.fill(twirl, this.wound, thick)
    }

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

    if (lifting) this.stretch(x, tipY + (this.wound === null ? 0 : 0.1), z, up, thick, this.wound === null ? swap : 1)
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

  private fill(twirl: THREE.Object3D, wound: number, thick: number) {
    // Runny ambuyat slides straight off.
    twirl.visible = thick > 0.25 && wound > 0.02
    twirl.scale.set(wound, 0.4 + wound * 0.6, wound).multiplyScalar(0.55 + thick * 0.55)
  }

  /** Thick goo stretches in long ropes. Thin goo snaps and drips. */
  private stretch(x: number, tipY: number, z: number, up: number, thick: number, swap: number) {
    const late = Math.max(0, this.liftTime - 0.9)
    const wound = this.wound ?? THREE.MathUtils.smoothstep(this.liftTime, SWAP_SECONDS * 0.7, 1.5)
    const { root, twirl } = this.candas
    root.visible = true
    root.position.set(x - (1 - swap) * 1.2, tipY + (1 - swap) * 2, z)
    root.rotation.set(0.1, this.wound !== null ? this.spun : this.kitchen.calm ? 0 : wound * Math.PI * 3, 0)
    this.fill(twirl, wound, thick)
    this.strands.forEach((s, i) => {
      const main = i === 0
      const waist = (main ? 0.15 : 0.035) * thick - late * (0.16 - thick * 0.135) * (main ? 0.6 : 0.35)
      if (waist <= 0.004 || up <= 0.02) { s.mesh.visible = false; return }
      const a = i * 2.1
      const fx = main ? 0 : Math.cos(a) * 0.5 * up, fz = main ? 0 : Math.sin(a) * 0.3 * up
      const sway = this.kitchen.calm ? 0 : Math.sin(this.liftTime * 5 + i) * 0.05 * up
      s.shape((t, o) => {
        o.set(x + fx * t * t + sway * Math.sin(t * Math.PI), tipY + 0.12 + (this.level - 0.1 - tipY - 0.12) * t, z + fz * t * t)
        // Wide where it leaves the mouthful and where it melts back into the bowl.
        const foot = Math.pow(t, 7), top = Math.pow(1 - t, 5)
        return waist * (1 + top * (main ? 0.9 : 0.6) + foot * (main ? 2.1 : 1.6))
      })
    })
  }

  private splash(x: number, z: number) {
    const d = this.drops.find((v) => !v.mesh.visible)
    if (!d) return
    d.mesh.visible = true
    d.mesh.position.set(x, this.level + 0.1, z)
    d.v.set(this.stir.vel.x * 0.35 + (Math.random() - 0.5) * 2, 2.6 + Math.random() * 1.6, this.stir.vel.y * 0.35 + (Math.random() - 0.5) * 2)
  }
}
