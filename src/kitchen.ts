import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { makeTable } from './models.ts'

export type Framing = { lookAt: THREE.Vector3; fitWidth: number; minDistance: number; pitch: number }
export const COOKING: Framing = { lookAt: new THREE.Vector3(0, 0.45, 0), fitWidth: 1.85, minDistance: 6.6, pitch: 41 }

/** The room every dish shares: renderer, light, table and camera. Holds one view at a time. */
export class Kitchen {
  readonly camera = new THREE.PerspectiveCamera(46, 1, 0.1, 60)
  readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private sun = new THREE.DirectionalLight('#ffd9a0', 2.6)
  private ray = new THREE.Raycaster()
  private view?: THREE.Object3D
  private framing = COOKING
  private close?: Framing
  private ratio = Math.min(devicePixelRatio, 2)
  private slow = 0

  constructor(private canvas: HTMLCanvasElement, private onChange: () => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(this.ratio)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.scene.environmentIntensity = 0.55
    this.lightRoom()

    this.sun.position.set(3.5, 6, -2.5)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    this.sun.shadow.radius = 4
    Object.assign(this.sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 14 })
    this.sun.shadow.normalBias = 0.03
    this.scene.add(this.sun, new THREE.HemisphereLight('#ffe9c9', '#6a4326', 0.9), makeTable())

    this.resize()
    new ResizeObserver(() => { this.resize(); onChange() }).observe(canvas)
    // Phones can drop the 3D context while the app is in the background.
    canvas.addEventListener('webglcontextrestored', () => { this.lightRoom(); onChange() })
  }

  private lightRoom() {
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    this.scene.environment = pmrem.fromScene(room, 0.04).texture
    freeMemory(room)
    pmrem.dispose()
  }

  show(view: THREE.Object3D, framing = COOKING) {
    if (this.view) { this.scene.remove(this.view); freeMemory(this.view) }
    this.view = view
    this.framing = framing
    if (framing !== COOKING) this.close = undefined
    this.scene.add(view)
    this.resize()
    this.onChange()
  }

  /** Lets a cooking step move the camera in on something small, or with nothing, back out again. */
  aim(close?: Framing) {
    this.close = close
    this.resize()
  }

  private resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight
    this.renderer.setSize(w, h, false)
    const { lookAt, fitWidth, minDistance, pitch } = this.close ?? this.framing
    this.camera.aspect = w / h
    // Back away until the food fits the width of a narrow phone.
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    const dist = Math.max(minDistance, fitWidth / (half * this.camera.aspect) + 0.6)
    const tilt = THREE.MathUtils.degToRad(pitch)
    this.camera.position.set(lookAt.x, lookAt.y + Math.sin(tilt) * dist, lookAt.z + Math.cos(tilt) * dist)
    this.camera.lookAt(lookAt)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
  }

  private cast(x: number, y: number) {
    const box = this.canvas.getBoundingClientRect()
    this.ray.setFromCamera(new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2), this.camera)
    return this.ray
  }

  /** Where a screen point lands on a level plane at the given height. */
  pointAt(x: number, y: number, height: number) {
    return this.cast(x, y).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3())
  }

  /** Where a point in the scene appears on the screen. */
  screenOf(point: THREE.Vector3) {
    const p = point.clone().project(this.camera), box = this.canvas.getBoundingClientRect()
    return { x: box.left + ((p.x + 1) / 2) * box.width, y: box.top + ((1 - p.y) / 2) * box.height }
  }

  /** Which of these objects is under a screen point, if any. */
  pick(x: number, y: number, from: THREE.Object3D[]) {
    const hit = this.cast(x, y).intersectObjects(from, true)[0]
    return from.find((o) => { let at: THREE.Object3D | null = hit?.object ?? null; while (at) { if (at === o) return true; at = at.parent } return false })
  }

  render() { this.renderer.render(this.scene, this.camera) }

  /** Trade sharpness, then shadows, for speed when a phone cannot keep up. */
  watchSpeed(dt: number) {
    this.slow = Math.max(0, this.slow + (dt > 1 / 38 ? 1 : -1))
    if (this.slow < 60) return
    this.slow = 0
    if (this.ratio > 1.4) this.ratio = 1.4
    else if (this.sun.castShadow) { this.sun.castShadow = false; return }
    else if (this.ratio > 1) this.ratio = 1
    else return
    this.renderer.setPixelRatio(this.ratio)
    this.resize()
  }
}

/** Releases the GPU memory of everything under an object. */
export function freeMemory(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    mesh.geometry?.dispose()
    for (const m of [mesh.material].flat()) {
      if (!m) continue
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose()
      m.dispose()
    }
  })
}
