import * as THREE from 'three'

const N = 48
const RINGS = 24
const COUNT = N * N

/** Raw and finished colours, each a light and dark tone that swirl together. */
export type Palette = { raw: [Rgb, Rgb]; done: [Rgb, Rgb]; deep?: Rgb; alpha: number }
type Rgb = [number, number, number]
const AMBUYAT: Palette = { raw: [[0.8, 0.75, 0.66], [0.9, 0.87, 0.8]], done: [[0.5, 0.37, 0.19], [0.66, 0.53, 0.32]], alpha: 0.56 }

/** The ambuyat surface: a disc that ripples as liquid and holds furrows as paste. */
export class GooSurface {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  private ux = new Float32Array(COUNT)
  private uz = new Float32Array(COUNT)
  private rad = new Float32Array(COUNT)
  private ang = new Float32Array(COUNT)
  private wave = new Float32Array(COUNT)
  private waveV = new Float32Array(COUNT)
  private paste = new Float32Array(COUNT)
  private scratch = new Float32Array(COUNT)
  private swirl = new Float32Array(RINGS + 1)
  private omega = new Float32Array(RINGS + 1)
  private stirred = 0
  private uniforms: Record<string, THREE.IUniform>

  constructor(colours = AMBUYAT) {
    const v = (c: Rgb) => ({ value: new THREE.Vector3(...c) })
    this.uniforms = {
      uCook: { value: 0 }, uLumps: { value: 0 }, uBoil: { value: 0 }, uBurn: { value: 0 }, uTime: { value: 0 },
      uAlpha: { value: colours.alpha }, uDeepOn: { value: colours.deep ? 1 : 0 }, uDeep: v(colours.deep ?? [0, 0, 0]),
      uRawA: v(colours.raw[0]), uRawB: v(colours.raw[1]), uDoneA: v(colours.done[0]), uDoneB: v(colours.done[1]),
    }
    const geo = new THREE.BufferGeometry()
    const disc = new Float32Array(COUNT * 2)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i
      const [x, z] = squareToDisc((i / (N - 1)) * 2 - 1, (j / (N - 1)) * 2 - 1)
      this.ux[k] = x; this.uz[k] = z
      this.rad[k] = Math.hypot(x, z); this.ang[k] = Math.atan2(z, x)
    }
    const index: number[] = []
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
      const a = j * N + i
      index.push(a, a + N, a + 1, a + 1, a + N, a + N + 1)
    }
    geo.setIndex(index)
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3).setUsage(THREE.DynamicDrawUsage))
    // Lumps ride round whole, so they get coordinates that turn but never shear.
    geo.setAttribute('aLump', new THREE.BufferAttribute(new Float32Array(COUNT * 2), 2).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aDisc', new THREE.BufferAttribute(disc, 2).setUsage(THREE.DynamicDrawUsage))

    const mat = new THREE.MeshStandardMaterial({ roughness: 0.16, metalness: 0, transparent: true, envMapIntensity: 0.9 })
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aDisc, aLump; varying vec2 vDisc, vLump;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDisc = aDisc; vLump = aLump;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 vDisc, vLump; uniform float uCook, uLumps, uBoil, uBurn, uTime, uAlpha, uDeepOn; uniform vec3 uDeep, uRawA, uRawB, uDoneA, uDoneB;
          float bubbleAt(vec2 p){ vec2 i = floor(p), f = fract(p) - .5; float h = fract(sin(dot(i, vec2(12.9, 78.2))) * 437.5);
            float life = fract(uTime * (.5 + h) + h * 9.), r = life * .42; float d = length(f);
            return step(h, uBoil) * (1. - life) * (smoothstep(r - .1, r, d) - smoothstep(r, r + .05, d)); }
          float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4371.5); }
          float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
            return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
          float lumpAt(vec2 p){ vec2 i = floor(p), f = fract(p) - .5;
            vec2 o = vec2(hash(i), hash(i + 7.7)) - .5;
            float size = .12 + .26 * hash(i + 3.1);
            return step(hash(i + 19.), max(0., uLumps - .07) * 1.5) * (1. - smoothstep(size * .7, size, length(f - o * .4))); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float cloud = noise(vDisc * 4.) * .65 + noise(vDisc * 11.) * .35;
          float clear = smoothstep(cloud * .7, cloud * .7 + .38, uCook * 1.1);
          vec3 raw = mix(uRawA, uRawB, cloud);
          vec3 done = mix(mix(uDoneA, uDoneB, cloud), uDeep, uDeepOn * smoothstep(.55, 1.05, uCook));
          float lump = max(lumpAt(vLump * 7.), lumpAt(vLump * 11. + 4.));
          diffuseColor.rgb = mix(mix(raw, done, clear), vec3(.93, .9, .84), lump * .85);
          diffuseColor.a = mix(mix(.98, uAlpha, clear), .97, lump);
          diffuseColor.rgb += (bubbleAt(vLump * 6.) + bubbleAt(vLump * 9. + 5.)) * vec3(.5, .42, .28);
          diffuseColor.rgb *= 1. - .85 * uBurn;`)
        .replace('#include <opaque_fragment>', `
          float edge = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
          diffuseColor.a = min(1., diffuseColor.a + edge * .5);
          #include <opaque_fragment>`)
    }
    this.mesh = new THREE.Mesh(geo, mat)
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
  }

  /** Normals from neighbouring grid points: much cheaper on phones than computeVertexNormals. */
  private shade(p: Float32Array) {
    const attr = this.mesh.geometry.attributes.normal as THREE.BufferAttribute
    const n = attr.array as Float32Array
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i
      const l = (i > 0 ? k - 1 : k) * 3, r = (i < N - 1 ? k + 1 : k) * 3
      const u = (j > 0 ? k - N : k) * 3, d = (j < N - 1 ? k + N : k) * 3
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2]
      const bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2]
      let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax
      // The square grid folds flat at its four corners on the rim.
      const len = Math.hypot(x, y, z)
      if (len < 1e-9) { x = 0; y = 1; z = 0 } else { x /= len; y /= len; z /= len }
      n[k * 3] = x; n[k * 3 + 1] = y; n[k * 3 + 2] = z
    }
    attr.needsUpdate = true
  }

  reset() {
    for (const a of [this.wave, this.waveV, this.paste, this.swirl, this.omega]) a.fill(0)
    this.stirred = 0
  }

  /** sx, sz and vx, vz are the spoon's position and velocity in bowl units, where 1 is the rim. */
  update(dt: number, s: { radius: number; level: number; thick: number; cook: number; lumps: number
    sx: number; sz: number; vx: number; vz: number; dip: number; pour: number; px: number; pz: number; boil?: number; burn?: number; time?: number }) {
    const { wave, waveV, paste, ux, uz, rad, ang } = this
    const speed = Math.hypot(s.vx, s.vz)
    const dirX = speed > 0.01 ? s.vx / speed : 0, dirZ = speed > 0.01 ? s.vz / speed : 0
    const push = Math.min(speed, 5)

    const lap = this.scratch
    const smooth = (f: Float32Array) => {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = j * N + i
        lap[k] = f[j > 0 ? k - N : k] + f[j < N - 1 ? k + N : k] + f[i > 0 ? k - 1 : k] + f[i < N - 1 ? k + 1 : k] - 4 * f[k]
      }
    }
    // The ripple maths blows up on long frames, so slow phones take several short steps.
    const steps = Math.ceil(dt * 90), h = dt / steps
    const damp = Math.exp(-h * 2.2)
    for (let n = 0; n < steps; n++) {
      smooth(wave)
      for (let k = 0; k < COUNT; k++) {
        const dx = ux[k] - s.sx, dz = uz[k] - s.sz
        let force = falloff(dx * dx + dz * dz, 45) * s.dip * push * (dx * dirX + dz * dirZ) * 12.8
        if (s.pour > 0) {
          const qx = ux[k] - s.px, qz = uz[k] - s.pz
          force -= falloff(qx * qx + qz * qz, 90) * s.pour * (2 + Math.random() * 4)
        }
        waveV[k] = (waveV[k] + (lap[k] * 620 - wave[k] * 14 + force) * h) * damp
      }
      for (let k = 0; k < COUNT; k++) wave[k] = clampAbs(wave[k] + waveV[k] * h, 0.09)
    }

    smooth(paste)
    const relax = 0.55
    for (let k = 0; k < COUNT; k++) {
      const dx = ux[k] - s.sx, dz = uz[k] - s.sz
      const near = falloff(dx * dx + dz * dz, 38) * s.dip
      const ahead = (dx * dirX + dz * dirZ) * 6
      const dig = near * push * (ahead * 0.9 - 0.32)
      paste[k] = clampAbs(paste[k] + (dig + lap[k] * 3.2 - paste[k] * relax) * dt, 0.2)
    }

    const sr = Math.hypot(s.sx, s.sz)
    const spin = sr > 0.08 ? (s.sx * s.vz - s.sz * s.vx) / (sr * sr) : 0
    let mean = 0
    for (let r = 0; r <= RINGS; r++) {
      const d = r / RINGS - sr
      const want = clampAbs(spin, 9) * Math.exp(-d * d * 7) * 0.55
      this.omega[r] += (want - this.omega[r]) * Math.min(1, dt * (1.2 + s.thick * 5))
      this.swirl[r] += this.omega[r] * dt
      mean += this.swirl[r]
    }
    mean /= RINGS + 1
    // Unwind slowly so streaks never twist into noise.
    for (let r = 0; r <= RINGS; r++) this.swirl[r] += (mean - this.swirl[r]) * dt * 0.7
    this.stirred += (Math.min(1, speed * 0.5) - this.stirred) * dt * (speed > 0.3 ? 2 : 0.25)

    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute
    const disc = this.mesh.geometry.attributes.aDisc as THREE.BufferAttribute
    const lumpAttr = this.mesh.geometry.attributes.aLump as THREE.BufferAttribute
    const l = lumpAttr.array as Float32Array, cos = Math.cos(mean), sin = Math.sin(mean)
    const p = pos.array as Float32Array, d = disc.array as Float32Array
    const fold = s.thick * (0.5 + this.stirred) * 0.026
    for (let k = 0; k < COUNT; k++) {
      const r = rad[k], ring = Math.min(RINGS - 1e-3, r * RINGS), i = ring | 0, f = ring - i
      const a = ang[k] - (this.swirl[i] * (1 - f) + this.swirl[i + 1] * f)
      const folds = (Math.sin(2 * a + 6 * r) + 0.6 * Math.sin(5 * a - 10 * r + 1)) * Math.min(1, r * 2.5) * fold
      const rim = Math.max(0, r - 0.93) * 0.35
      p[k * 3] = ux[k] * s.radius
      p[k * 3 + 1] = s.level + wave[k] * (1 - s.thick) + paste[k] * s.thick + folds + rim
      p[k * 3 + 2] = uz[k] * s.radius
      d[k * 2] = Math.cos(a) * r; d[k * 2 + 1] = Math.sin(a) * r
      l[k * 2] = ux[k] * cos + uz[k] * sin; l[k * 2 + 1] = uz[k] * cos - ux[k] * sin
    }
    pos.needsUpdate = disc.needsUpdate = lumpAttr.needsUpdate = true
    this.shade(p)
    this.uniforms.uCook.value = s.cook
    this.uniforms.uLumps.value = s.lumps
    this.uniforms.uBoil.value = s.boil ?? 0
    this.uniforms.uBurn.value = s.burn ?? 0
    this.uniforms.uTime.value = s.time ?? 0
    this.mesh.material.roughness = 0.3 - s.cook * 0.18
  }
}

/** A bump that fades with distance. Skips the slow exp() where it would be close to nothing. */
const falloff = (d2: number, tight: number) => (d2 * tight > 7 ? 0 : Math.exp(-d2 * tight))

const clampAbs = (v: number, m: number) => Math.max(-m, Math.min(m, v))

function squareToDisc(a: number, b: number): [number, number] {
  if (a === 0 && b === 0) return [0, 0]
  const [r, t] = Math.abs(a) > Math.abs(b)
    ? [a, (Math.PI / 4) * (b / a)]
    : [b, Math.PI / 2 - (Math.PI / 4) * (a / b)]
  return [r * Math.cos(t), r * Math.sin(t)]
}

/** A tube whose path and width change every frame: used for poured water and stretched goo. */
export class Strand {
  readonly mesh: THREE.Mesh
  private static SIDES = 8
  private pos: THREE.BufferAttribute
  constructor(private points: number, material: THREE.Material) {
    const S = Strand.SIDES
    const geo = new THREE.BufferGeometry()
    this.pos = new THREE.BufferAttribute(new Float32Array(points * S * 3), 3).setUsage(THREE.DynamicDrawUsage)
    geo.setAttribute('position', this.pos)
    const index: number[] = []
    for (let i = 0; i < points - 1; i++) for (let j = 0; j < S; j++) {
      const a = i * S + j, b = i * S + ((j + 1) % S)
      index.push(a, b, a + S, b, b + S, a + S)
    }
    geo.setIndex(index)
    this.mesh = new THREE.Mesh(geo, material)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
  }
  /** at(t) writes the centre into out and returns the radius there. */
  shape(at: (t: number, out: THREE.Vector3) => number) {
    const S = Strand.SIDES, c = new THREE.Vector3()
    for (let i = 0; i < this.points; i++) {
      const r = at(i / (this.points - 1), c)
      for (let j = 0; j < S; j++) {
        const a = (j / S) * Math.PI * 2
        this.pos.setXYZ(i * S + j, c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r)
      }
    }
    this.pos.needsUpdate = true
    this.mesh.geometry.computeVertexNormals()
    this.mesh.visible = true
  }
}
