import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GooSurface, Strand } from './goo.ts'
import { bowlRadiusAt, makeBowl, makeKettle, makeSides, makeSpoon, makeTable, softDot } from './models.ts'
import { KETTLE_CAPACITY, thickness, type Goo } from './sim.ts'

const LIFT_SECONDS = 2.6
const POUR_AT = new THREE.Vector2(-0.3, -0.42) // in bowl units
const levelFor = (water: number) => 0.4 + (water / KETTLE_CAPACITY) * 0.5

export class Kitchen {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(46, 1, 0.1, 60)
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
  private ray = new THREE.Raycaster()
  private level = levelFor(0)
  private pourShown = 0
  private liftTime = -1
  private pixelRatio = Math.min(devicePixelRatio, 2)
  private slow = 0
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.55
    pmrem.dispose()

    const sun = new THREE.DirectionalLight('#ffd9a0', 2.6)
    sun.position.set(3.5, 6, -2.5)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.radius = 4
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 14 })
    sun.shadow.normalBias = 0.03
    this.scene.add(sun, new THREE.HemisphereLight('#ffe9c9', '#6a4326', 0.9))

    const sides = makeSides(); sides.position.set(1.55, 0, -2.35)
    this.scene.add(makeTable(), makeBowl(), sides, this.goo.mesh, this.spoon, this.kettle)

    const wet = new THREE.MeshStandardMaterial({ color: '#e6f4f2', roughness: 0.08, transparent: true, opacity: 0.6 })
    const sticky = new THREE.MeshStandardMaterial({ color: '#cfc2a4', roughness: 0.14, transparent: true, opacity: 0.86 })
    this.stream = new Strand(16, wet)
    this.strands = [0, 1, 2, 3].map(() => new Strand(22, sticky))
    this.blob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), sticky)
    this.blob.visible = false
    this.scene.add(this.stream.mesh, ...this.strands.map((s) => s.mesh), this.blob)

    const dropGeo = new THREE.SphereGeometry(0.045, 8, 6)
    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(dropGeo, sticky); mesh.visible = false
      this.drops.push({ mesh, v: new THREE.Vector3() }); this.scene.add(mesh)
    }
    if (!this.calm) {
      const map = softDot()
      for (let i = 0; i < 9; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }))
        this.steam.push(s); this.scene.add(s)
      }
    }
    this.resize()
    addEventListener('resize', () => this.resize())
  }

  private resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight
    this.renderer.setSize(w, h, false)
    const aspect = w / h
    this.camera.aspect = aspect
    // Back away until the bowl fits the width of a narrow phone.
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    const dist = Math.max(6.6, 1.85 / (half * aspect) + 0.6)
    const pitch = THREE.MathUtils.degToRad(41)
    this.camera.position.set(0, 0.45 + Math.sin(pitch) * dist, Math.cos(pitch) * dist)
    this.camera.lookAt(0, 0.45, 0)
    this.camera.updateProjectionMatrix()
  }

  /** Point the spoon at a screen position. */
  aim(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect()
    this.ray.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), this.camera)
    const hit = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.level), new THREE.Vector3())
    if (!hit) return
    const r = bowlRadiusAt(this.level)
    this.target.set(hit.x / r, hit.z / r).clampLength(0, 0.76)
  }

  /** Keyboard stirring: walk the spoon round the bowl. */
  turn(radians: number) {
    const a = this.target.angle() + radians
    this.target.set(Math.cos(a), Math.sin(a)).multiplyScalar(0.55)
  }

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

  /** Draws a frame. Returns true once the lift animation has played out. */
  render(dt: number, time: number, g: Goo, pour: number, tooFast: boolean) {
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
        const wob = this.calm ? 0 : Math.sin(time * 24 + t * 9) * 0.008 * t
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

    this.renderer.render(this.scene, this.camera)
    this.watchSpeed(dt)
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
      const sway = this.calm ? 0 : Math.sin(this.liftTime * 5 + i) * 0.05 * up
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

  /** Drop the resolution when a phone cannot keep up. */
  private watchSpeed(dt: number) {
    this.slow = Math.max(0, this.slow + (dt > 1 / 38 ? 1 : -1))
    if (this.slow > 70 && this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio - 0.35)
      this.renderer.setPixelRatio(this.pixelRatio)
      this.resize()
      this.slow = 0
    }
  }
}
