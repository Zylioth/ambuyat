import * as THREE from 'three'
import { platePicture } from './plates.ts'
import { gelMaterial, grilledMaterial, type AmbuyatLook, type PanggangLook, type PenyaramLook, type WajidLook } from './look.ts'

// Placeholder shapes. Each function can be swapped for a Blender GLB later.
export const BOWL_R = 1.5
export const BOWL_H = 1.05

/** Inner bowl radius at a height above the table. */
export const bowlRadiusAt = (y: number) => BOWL_R * Math.sqrt(1 - (1 - Math.min(y, BOWL_H) / BOWL_H) ** 2)

const std = (color: number | string, roughness = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra })

function shadowed<T extends THREE.Object3D>(o: T): T {
  o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true } })
  return o
}

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Pass Blender's wood picture for the painted bowl. */
export function makeBowl(wood?: THREE.Texture) {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= 24; i++) { const y = (i / 24) * BOWL_H; pts.push(new THREE.Vector2(bowlRadiusAt(y), y + 0.03)) }
  pts.push(new THREE.Vector2(BOWL_R + 0.07, BOWL_H + 0.06), new THREE.Vector2(BOWL_R + 0.13, BOWL_H + 0.01))
  for (let i = 20; i >= 0; i--) { const y = (i / 24) * BOWL_H; pts.push(new THREE.Vector2(bowlRadiusAt(y) * 1.03 + 0.09, y)) }
  const grain = wood ?? canvasTexture(512, 128, (c) => {
    c.fillStyle = '#7a4524'; c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 70; i++) {
      c.strokeStyle = `rgba(${i % 2 ? '45,20,8' : '176,110,62'},${0.08 + Math.random() * 0.16})`
      c.lineWidth = 0.5 + Math.random() * 2
      const y = Math.random() * 128
      c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke()
    }
  })
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), std('#ffffff', 0.5, { map: grain, side: THREE.DoubleSide }))
  bowl.position.y = 0.045 // sits on the woven mat
  return shadowed(bowl)
}

/** The origin is the tip of the paddle, so it can be placed straight into the goo. */
export function makeSpoon() {
  const g = new THREE.Group()
  const wood = std('#d9a566', 0.6)
  const paddle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), wood)
  paddle.scale.set(1, 1.35, 0.28); paddle.position.y = 0.12
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 2.7, 12), wood)
  handle.position.y = 1.65
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), wood)
  knob.position.y = 3
  g.add(paddle, handle, knob)
  return shadowed(g)
}

/** The origin is the tip of the spout, so tilting keeps the stream in place. */
export function makeKettle() {
  const g = new THREE.Group(), body = new THREE.Group()
  const enamel = std('#1c7f86', 0.25), dark = std('#2b1a10', 0.6), rim = std('#fff3dc', 0.3)
  const profile = [[0, 0], [0.52, 0], [0.62, 0.1], [0.62, 0.32], [0.48, 0.62], [0.32, 0.74], [0.32, 0.79]].map(([x, y]) => new THREE.Vector2(x, y))
  body.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 40), enamel))
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), enamel)
  lid.scale.y = 0.35; lid.position.y = 0.78
  const lidRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 32), rim)
  lidRim.rotation.x = Math.PI / 2; lidRim.position.y = 0.78
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), dark); knob.position.y = 0.95
  const path = new THREE.CatmullRomCurve3([[0.5, 0.2], [0.75, 0.32], [0.88, 0.58], [1.05, 0.7]].map(([x, y]) => new THREE.Vector3(x, y, 0)))
  const spout = new THREE.Mesh(new THREE.TubeGeometry(path, 16, 0.085, 12), enamel)
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 28, Math.PI), dark); handle.position.y = 0.72
  body.add(lid, lidRim, knob, spout, handle)
  body.position.set(-1.05, -0.7, 0)
  g.add(body)
  return shadowed(g)
}

export function makeTable() {
  const g = new THREE.Group()
  const planks = canvasTexture(1024, 1024, (c) => {
    for (let i = 0; i < 6; i++) {
      c.fillStyle = ['#a8693a', '#9c5f33', '#b07243', '#a2653a', '#ab6c3c', '#985c31'][i]
      c.fillRect(0, i * 171, 1024, 171)
      for (let k = 0; k < 40; k++) {
        c.strokeStyle = `rgba(70,32,12,${0.05 + Math.random() * 0.12})`; c.lineWidth = 1 + Math.random() * 2
        const y = i * 171 + Math.random() * 168
        c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(340, y + 8, 680, y - 8, 1024, y); c.stroke()
      }
      c.fillStyle = '#4d2811'; c.fillRect(0, i * 171, 1024, 5)
    }
  })
  const top = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 9), std('#ffffff', 0.75, { map: planks }))
  top.position.set(0, -0.15, 1.1)
  const weave = canvasTexture(512, 512, (c) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const ring = Math.floor(Math.hypot(x - 15.5, y - 15.5) / 2.6)
      const flip = (x + y) % 2
      c.fillStyle = ring === 5 ? (flip ? '#a63323' : '#bd4533') : flip ? '#d3b26c' : '#e3c885'
      c.fillRect(x * 16, y * 16, 16, 16)
      c.fillStyle = 'rgba(80,48,12,.22)'
      if (flip) c.fillRect(x * 16, y * 16 + 13, 16, 3); else c.fillRect(x * 16 + 13, y * 16, 3, 16)
    }
  })
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.04, 56), [std('#c9a75f'), std('#ffffff', 0.9, { map: weave }), std('#c9a75f')])
  mat.position.y = 0.02
  g.add(top, mat)
  return shadowed(g)
}

/** A dish of chilli cacah and two limes, to dress the table. */
export function makeSides() {
  const g = new THREE.Group()
  const dish = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.02], [0.3, 0.04], [0.42, 0.24], [0.46, 0.24], [0.34, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 32), std('#fff3dc', 0.3, { side: THREE.DoubleSide }))
  const sauce = new THREE.Mesh(new THREE.CircleGeometry(0.385, 32), std('#a8331b', 0.15))
  sauce.rotation.x = -Math.PI / 2; sauce.position.y = 0.17
  g.add(dish, sauce)
  for (const [x, z, s] of [[-0.62, 0.12, 0.17], [-0.5, -0.3, 0.15]]) {
    const lime = new THREE.Mesh(new THREE.SphereGeometry(s, 18, 14), std('#6f9a2f', 0.45))
    lime.position.set(x, s, z); lime.scale.x = 1.15
    g.add(lime)
  }
  return shadowed(g)
}

export const softDot = () => canvasTexture(64, 64, (c) => {
  const r = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = r; c.fillRect(0, 0, 64, 64)
})

const ring = (points: number[][], material: THREE.Material) =>
  new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 40), material)

export function makePlate(color: string) {
  return ring([[0, 0.03], [0.6, 0.04], [0.82, 0.13], [0.86, 0.13], [0.64, 0], [0, 0]], std(color, 0.3, { side: THREE.DoubleSide }))
}

/** A piece made in Blender, wearing its painted picture. */
const painted = (look: AmbuyatLook, part: keyof AmbuyatLook['shapes'], roughness = 0.4) =>
  shadowed(new THREE.Mesh(look.shapes[part], std('#d6d2cc', roughness, { map: look.props })))

/** Bamboo candas with its tip at the origin, pointing up. The wound mouthful shows once there is some. */
export function makeCandas(look: AmbuyatLook) {
  const root = new THREE.Group()
  const twirl = shadowed(new THREE.Mesh(look.shapes.twirl, gelMaterial()))
  root.add(painted(look, 'candas', 0.55), twirl)
  return { root, twirl }
}

/** Blender's cacah in pieces, so it can be shown being made. The paste is the tempoyak before the chilli is worked in. */
export function makeCacah(look: AmbuyatLook) {
  const root = new THREE.Group()
  const bowl = painted(look, 'cacahBowl'), sauce = painted(look, 'sauce', 0.25), rings = painted(look, 'rings', 0.3)
  const shallot = painted(look, 'shallot'), lime = painted(look, 'lime')
  const paste = new THREE.Mesh(look.shapes.sauce.clone(), std('#d9a93c', 0.35, { transparent: true }))
  paste.position.y = 0.004
  // The lime turns over and is squeezed about its own middle.
  lime.geometry = lime.geometry.clone()
  lime.geometry.computeBoundingBox()
  lime.geometry.boundingBox!.getCenter(lime.position)
  lime.geometry.center()
  root.add(bowl, sauce, paste, rings, shallot, lime)
  return { root, sauce, paste, rings, shallot, lime }
}

/** One whole chilli, lying flat with its middle at the origin. */
export function makeChilli(look: AmbuyatLook) {
  const g = new THREE.Group(), geometry = look.shapes.chilli.clone().center()
  g.add(shadowed(new THREE.Mesh(geometry, std('#d6d2cc', 0.3, { map: look.props }))))
  return g
}

/** A stone pestle with its working end at the origin. */
export function makePestle() {
  const points = [[0, 0], [0.13, 0.03], [0.17, 0.14], [0.1, 0.34], [0.085, 0.95], [0.12, 1.1], [0, 1.14]]
  return shadowed(new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 24), std('#8d857a', 0.85)))
}

/** Blender's cacah, chillies and woven mat. */
export function makePaintedSides(look: AmbuyatLook) {
  const g = new THREE.Group()
  const cacah = makeCacah(look), chilli = painted(look, 'chilli', 0.3)
  cacah.paste.visible = false
  chilli.position.set(-0.95, 0.06, 0.05)
  g.add(cacah.root, chilli)
  return g
}
export function makePaintedMat(look: AmbuyatLook) {
  const mat = new THREE.Mesh(new THREE.CircleGeometry(2.05, 56), std('#dcd0ba', 0.85, { map: look.mat }))
  mat.rotation.x = -Math.PI / 2; mat.position.y = 0.044
  mat.receiveShadow = true
  return mat
}

/** The same bowl with Blender's look: a calm pool and a mouthful wound on the candas. */
export function makePaintedServing(look: AmbuyatLook) {
  const g = new THREE.Group(), all = new THREE.Group()
  const pool = shadowed(new THREE.Mesh(look.shapes.pool, gelMaterial()))
  pool.scale.set(1.22, 1, 1.22); pool.position.y = 0.72
  const { root: candas } = makeCandas(look)
  candas.position.set(-0.25, 0.8, 0.2); candas.rotation.z = -0.75; candas.scale.setScalar(0.95)
  all.add(makeBowl(look.bowl), pool, candas)
  all.scale.setScalar(0.62)
  g.add(all)
  return g
}

/** A finished bowl of ambuyat with a candas resting on the rim. */
export function makeAmbuyatServing() {
  const g = new THREE.Group()
  const bowl = makeBowl()
  bowl.scale.setScalar(0.62)
  const goo = new THREE.Mesh(new THREE.SphereGeometry(0.86, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#d9cba8', 0.12, { transparent: true, opacity: 0.93 }))
  goo.scale.y = 0.2; goo.position.y = 0.46
  const curl = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 12, 32, Math.PI * 1.5), std('#e2d6b8', 0.12))
  curl.rotation.x = -Math.PI / 2; curl.position.set(0.05, 0.6, 0.05); curl.scale.z = 0.7
  const candas = new THREE.Group(), bamboo = std('#d9b56b', 0.6)
  for (const side of [-1, 1]) {
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.016, 1.35, 8), bamboo)
    prong.rotation.z = side * 0.06; prong.position.x = side * 0.045
    candas.add(prong)
  }
  candas.position.set(0.62, 0.95, 0); candas.rotation.set(0.25, 0, -0.95)
  g.add(bowl, goo, curl, candas)
  return shadowed(g)
}

/** Glossy, striped nyirik leaf. */
const nyirikMap = () => canvasTexture(256, 128, (c) => {
  c.fillStyle = '#2f7a1e'; c.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? 'rgba(20,60,10,.28)' : 'rgba(150,210,80,.16)'; c.fillRect(0, i * 3.2, 256, 1.6) }
  c.fillStyle = 'rgba(14,42,14,.6)'
  for (const x of [40, 196]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 16, 0); c.lineTo(x - 8, 128); c.lineTo(x - 22, 128); c.fill() }
})
const nyirik = () => std('#ffffff', 0.32, { map: nyirikMap(), side: THREE.DoubleSide })

/** Cooked wajid: sticky, amber and grainy. */
function makeWajidRice() {
  const grains = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#6b2c08'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ['#a3510f', '#8a3f0b', '#b9651a', '#7a3509'][i % 4]
      c.beginPath(); c.ellipse(Math.random() * 256, Math.random() * 256, 6, 2.6, Math.random() * 3, 0, 7); c.fill()
    }
  })
  const rice = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.56, 8, 20), std('#b88460', 0.42, { map: grains, bumpMap: grains, bumpScale: 2.5 }))
  rice.rotation.z = Math.PI / 2
  return shadowed(rice)
}

/** Makes finished parcels: a box puffed up in the middle, pinched at the ends, with a seam. */
function parcelMaker() {
  const body = new THREE.BoxGeometry(0.62, 0.17, 0.32, 14, 4, 8)
  const p = body.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = Math.abs(p.getX(i)) / 0.31, w = Math.abs(p.getZ(i)) / 0.16
    p.setY(i, p.getY(i) * (1.15 - 0.45 * u ** 4 - 0.4 * w ** 3))
    p.setZ(i, p.getZ(i) * (1 - 0.1 * u ** 3))
  }
  body.computeVertexNormals()
  const green = std('#ffffff', 0.28, { map: nyirikMap() }), seam = std('#1d4a14', 0.35)
  return () => {
    const o = new THREE.Group()
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.012, 0.035), seam)
    flap.position.set(0, 0.1, 0.03)
    o.add(new THREE.Mesh(body, green), flap)
    return shadowed(o)
  }
}

/** A plate of wajid parcels, with one opened to show the rice. */
export function makeWajidPlate() {
  const g = new THREE.Group()
  g.add(makePlate('#fff3dc'))
  const make = parcelMaker()
  const parcel = (x: number, y: number, z: number, turn: number, tilt = 0) => {
    const o = make()
    o.position.set(x, y, z); o.rotation.set(tilt, turn, 0)
    g.add(o)
  }
  parcel(-0.3, 0.15, -0.24, 1.2); parcel(0.02, 0.15, -0.28, 1.45); parcel(0.34, 0.15, -0.22, 1.75)
  parcel(-0.14, 0.32, -0.26, 1, 0.1); parcel(0.2, 0.32, -0.26, 1.9, 0.1)

  const open = new THREE.PlaneGeometry(1.35, 0.46, 20, 6)
  const q = open.attributes.position
  for (let i = 0; i < q.count; i++) {
    const u = Math.abs(q.getX(i)) / 0.675, w = q.getY(i) / 0.23
    q.setXYZ(i, q.getX(i), q.getY(i) * Math.sqrt(1 - u ** 3 * 0.96), w * w * 0.07 + u * u * 0.05)
  }
  open.computeVertexNormals()
  const sheet = new THREE.Mesh(open, nyirik())
  sheet.rotation.x = -Math.PI / 2; sheet.position.set(0, 0.15, 0.36)
  const rice = makeWajidRice()
  rice.position.set(0, 0.24, 0.36)
  g.add(sheet, rice)
  return shadowed(g)
}

/** The wajid itself, with its middle at the origin. */
export const makePaintedWajid = (look: WajidLook) =>
  shadowed(new THREE.Mesh(look.shapes.wajid, std('#ffffff', 0.36, { map: look.rice, normalMap: look.grain, side: THREE.DoubleSide })))

const parcelSkin = (look: WajidLook, part: 'parcelA' | 'parcelB') => std('#ffffff', 0.4, { map: look[part], side: THREE.DoubleSide })
/** One wrapped parcel, lying along x. Its stick is on the underside. */
export const makePaintedParcel = (look: WajidLook, part: 'parcelA' | 'parcelB') => shadowed(new THREE.Mesh(look.shapes[part], parcelSkin(look, part)))

/** Blender's plate: seven parcels, and one opened to show the wajid. */
export function makePaintedWajidPlate(look: WajidLook) {
  const g = new THREE.Group(), food = new THREE.Group()
  // x, height, z, turn, tilt and lean of each parcel, as in blender/build_wajid.py.
  const piles = {
    parcelA: [[-1, 0.186, -0.38, 60, 0, -0.1], [0.34, 0.151, -0.5, 99, 0, 0], [0.68, 0.391, -0.5, 108, 0.1, -0.05]],
    parcelB: [[-0.36, 0.151, -0.5, 80, 0, 0], [0.99, 0.186, -0.38, 118, 0, 0.1], [-0.66, 0.391, -0.48, 52, 0.1, 0.05], [0, 0.391, -0.44, 84, 0.1, 0]],
  }
  const at = new THREE.Object3D()
  for (const part of ['parcelA', 'parcelB'] as const) {
    // Drawn in one go per colour, to stay quick on phones.
    const pile = new THREE.InstancedMesh(look.shapes[part], parcelSkin(look, part), piles[part].length)
    piles[part].forEach(([x, y, z, turn, tilt, lean], i) => {
      at.position.set(x, y, z); at.rotation.set(lean, turn * Math.PI / 180, -tilt, 'YZX'); at.updateMatrix()
      pile.setMatrixAt(i, at.matrix)
    })
    food.add(pile)
  }
  const sheet = new THREE.Mesh(look.shapes.open, std('#ffffff', 0.5, { map: look.open, side: THREE.DoubleSide }))
  const rice = makePaintedWajid(look)
  sheet.scale.y = 1.25; sheet.position.y = 0.02
  rice.position.set(-0.02, 0.17, 0.822); rice.rotation.y = 5 * Math.PI / 180
  food.add(sheet, rice)
  food.scale.setScalar(0.525); food.position.y = 0.035
  g.add(makeEnamelPlate(), food)
  return shadowed(g)
}

/** Grilled rolls in charred banana leaf, pinned at both ends. */
export function makePanggangPlate() {
  const g = new THREE.Group()
  g.add(makePlate('#1c7f86'))
  const leaf = canvasTexture(256, 128, (c) => {
    c.fillStyle = '#7d8a3c'; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 64; i++) { c.fillStyle = `rgba(50,60,20,${0.1 + Math.random() * 0.2})`; c.fillRect(i * 4, 0, 1.5, 128) }
    for (let i = 0; i < 5; i++) {
      const y = 12 + i * 26, burn = c.createLinearGradient(0, y - 8, 0, y + 8)
      burn.addColorStop(0, 'rgba(35,20,10,0)'); burn.addColorStop(0.5, 'rgba(35,20,10,.85)'); burn.addColorStop(1, 'rgba(35,20,10,0)')
      c.fillStyle = burn; c.fillRect(0, y - 8, 256, 16)
    }
  })
  const skin = std('#ffffff', 0.65, { map: leaf }), rice = std('#f6ecd2', 0.6), wood = std('#d9b56b', 0.7)
  const roll = (x: number, y: number, z: number, turn: number) => {
    const r = new THREE.Group()
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 1.05, 20, 1, true), skin)
    skin.side = THREE.DoubleSide
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.92, 16), rice)
    r.add(log, core)
    for (const end of [-0.46, 0.46]) {
      const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.4, 6), wood)
      pick.rotation.z = Math.PI / 2; pick.position.y = end
      r.add(pick)
    }
    r.rotation.set(Math.PI / 2, 0, turn)
    r.position.set(x, y, z)
    g.add(r)
  }
  roll(-0.3, 0.19, 0, 0.5); roll(0, 0.19, 0, 0.5); roll(0.3, 0.19, 0, 0.5); roll(-0.02, 0.42, 0.02, 0.15)
  return shadowed(g)
}

export const KUALI_Y = 0.42
const KUALI_R = 1.5, KUALI_H = 0.75
export const kualiRadiusAt = (y: number) => KUALI_R * Math.sqrt(1 - (1 - Math.min(y, KUALI_H) / KUALI_H) ** 2)

/** A wide iron wok. Its base sits at the group's origin. */
export function makeKuali() {
  const pts: number[][] = []
  for (let i = 0; i <= 20; i++) { const y = (i / 20) * KUALI_H; pts.push([kualiRadiusAt(y), y + 0.02]) }
  pts.push([KUALI_R + 0.06, KUALI_H + 0.03])
  for (let i = 20; i >= 0; i--) { const y = (i / 20) * KUALI_H; pts.push([kualiRadiusAt(y) + 0.05, y - 0.02]) }
  const iron = std('#3a3b3d', 0.38, { metalness: 0.55, side: THREE.DoubleSide })
  const g = new THREE.Group()
  g.add(ring(pts, iron))
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 20, Math.PI), iron)
    ear.position.set(side * (KUALI_R + 0.02), KUALI_H, 0); ear.rotation.set(Math.PI / 2, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2)
    g.add(ear)
  }
  return shadowed(g)
}

/** A clay stove with flames that grow and flicker. */
export function makeStove(radius: number, count: number, spread = 0.8) {
  const g = new THREE.Group()
  const clay = std('#9a5636', 0.9)
  const pot = ring([[radius * 0.8, 0], [radius * 1.15, 0.1], [radius * 1.2, 0.36], [radius * 1.02, 0.36], [radius * 0.85, 0.14], [0, 0.12]], clay)
  g.add(shadowed(pot))
  const flame = new THREE.LatheGeometry([[0, 0], [0.08, 0.05], [0.105, 0.13], [0.085, 0.25], [0.04, 0.4], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x, y)), 12)
  const flames = Array.from({ length: count }, (_, i) => {
    const f = new THREE.Mesh(flame, new THREE.MeshBasicMaterial({ color: i % 3 ? '#ff8a2a' : '#ffd166', transparent: true, opacity: 0.8, depthWrite: false }))
    const a = (i / count) * Math.PI * 2
    f.position.set(Math.cos(a) * radius * spread, spread > 1 ? 0.3 : 0.16, Math.sin(a) * radius * spread)
    g.add(f)
    return f
  })
  return { root: g, burn(level: number, time: number) {
    flames.forEach((f, i) => { f.visible = level > 0.02; f.scale.set(0.8 + level * 0.5, Math.max(0.01, level * (0.9 + 0.35 * Math.sin(time * 11 + i * 2.3))), 0.8 + level * 0.5) })
  } }
}

export const FILLING_COLOUR = { udang: '#d9622b', daging: '#7d4526' }

/** One Blender banana-leaf roll lying along z. Each half chars on its own: side 0 starts facing down. */
export function makePaintedRoll(look: PanggangLook) {
  const root = new THREE.Group(), lay = new THREE.Group(), spin = new THREE.Group(), shape = new THREE.Group()
  const halves = [look.shapes.under, look.shapes.over].map((half) => {
    const { material, char } = grilledMaterial(look)
    shape.add(new THREE.Mesh(half, material))
    return char
  })
  const picks = [-1, 1].map((end) => {
    const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.52, 6), std('#e0c78e', 0.6))
    pick.rotation.set(0, 0, Math.PI / 2 + end * 0.2); pick.position.set(0, end * 0.88, -0.035)
    shape.add(pick)
    return pick
  })
  shape.scale.set(0.86, 0.68, 0.86)
  spin.add(shape); lay.rotation.x = Math.PI / 2; lay.add(spin); root.add(shadowed(lay))
  // A slim roll is hard to tap, so an unseen, wider one takes the touches.
  const reach = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.45, 8))
  reach.rotation.x = Math.PI / 2; reach.visible = false; root.add(reach)
  return { root, spin, picks, paint(side: 0 | 1, char: number) { halves[side].value = char } }
}

const ORANGE_GLASS = 2
let plate = 0
/** Picks which plate to serve on. Nenek's orders win new ones. */
export const usePlate = (n: number) => { plate = n }
export function makeEnamelPlate() {
  const g = new THREE.Group()
  if (!plate) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.017, 8, 56), std('#1c4796', 0.25))
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.128
    g.add(makePlate('#f6f1e6'), rim)
    return g
  }
  const o = makePlate('#ffffff'), look = o.material as THREE.MeshStandardMaterial, p = o.geometry.attributes.position, uv = o.geometry.attributes.uv
  // The picture is laid flat over the plate from above.
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 1.75, 0.5 - p.getZ(i) / 1.75)
  look.map = new THREE.CanvasTexture(platePicture(plate)); look.map.colorSpace = THREE.SRGBColorSpace; look.map.anisotropy = 4
  if (plate === ORANGE_GLASS) { look.color.set('#f2bd8a'); look.roughness = 0.08; look.transparent = true; look.opacity = 0.9 }
  g.add(o)
  return g
}

/** Blender's plate: two grilled rolls, and one opened to show the rice and filling. */
export function makePaintedPanggang(look: PanggangLook) {
  const g = new THREE.Group()
  g.add(makeEnamelPlate())
  for (const [x, z, turn, a, b] of [[-0.08, -0.5, 1.45, 0.78, 0.7], [0.06, -0.2, 1.62, 0.7, 0.8]]) {
    const { root, paint } = makePaintedRoll(look)
    paint(0, a); paint(1, b)
    root.position.set(x, 0.2, z); root.rotation.y = turn; root.scale.setScalar(0.88)
    g.add(root)
  }
  const open = new THREE.Group(), crumbs = std(FILLING_COLOUR.udang, 0.6, { map: look.filling, side: THREE.DoubleSide })
  open.add(
    new THREE.Mesh(look.shapes.leaf, std('#ffffff', 0.4, { map: look.open, side: THREE.DoubleSide })),
    new THREE.Mesh(look.shapes.rice, std('#ffffff', 0.45, { map: look.rice, side: THREE.DoubleSide })),
    ...[look.shapes.plugA, look.shapes.plugB, look.shapes.crumbs].map((part) => new THREE.Mesh(part, crumbs)),
  )
  open.scale.setScalar(0.66); open.position.set(0, 0.03, 0.36); open.rotation.y = 0.2
  g.add(open)
  return shadowed(g)
}

/** Blender's penyaram, which can be poured to any size, pushed out of round, puffed and browned. */
export function makePenyaram(look: PenyaramLook) {
  const geometry = look.shapes.penyaram.clone(), at = geometry.attributes.position
  const risen = Float32Array.from(at.array)
  const brown = { value: 1 }
  const material = std('#ffffff', 0.45, { map: look.skin })
  material.onBeforeCompile = (s) => {
    s.uniforms.uBrown = brown
    // Pale batter first, golden as it fries, then dark and black if left in.
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uBrown;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 batter = vec3(.55, .33, .12);
        diffuseColor.rgb = mix(batter, diffuseColor.rgb * mix(1.35, 1., smoothstep(.45, .75, uBrown)), smoothstep(.1, .65, uBrown));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.12, .08, .06), smoothstep(.85, 1.2, uBrown));`)
  }
  const mesh = shadowed(new THREE.Mesh(geometry, material)), turn = new THREE.Group(), root = new THREE.Group()
  turn.add(mesh); root.add(turn)
  let puffed = -1
  return {
    root,
    /** radius in scene units; wobble stretches it out towards angle. */
    shape(radius: number, wobble: number, angle: number) {
      const scale = radius / 0.6, stretch = 1 + Math.min(0.6, Math.max(0, wobble - 0.12) * 0.7)
      turn.rotation.y = -angle
      turn.scale.set(scale * stretch, scale, scale)
      turn.position.x = Math.cos(angle) * radius * (stretch - 1) * 0.6
      turn.position.z = Math.sin(angle) * radius * (stretch - 1) * 0.6
      mesh.rotation.y = angle
    },
    cook(colour: number, puff: number) {
      brown.value = colour
      if (Math.abs(puff - puffed) < 0.005) return
      puffed = puff
      for (let i = 0; i < at.count; i++) { const y = risen[i * 3 + 1]; at.setY(i, y > 0.03 ? 0.03 + (y - 0.03) * (0.08 + puff * 0.92) : y) }
      at.needsUpdate = true
      geometry.computeVertexNormals()
    },
  }
}

/** A plate of penyaram for nenek's table. */
export function makePenyaramPlate(look?: PenyaramLook) {
  const g = new THREE.Group()
  g.add(makeEnamelPlate())
  const spots = [[-0.34, 0.14, -0.2], [0.34, 0.14, -0.18], [0, 0.14, 0.34], [0, 0.27, -0.04]]
  spots.forEach(([x, y, z], i) => {
    let cake: THREE.Object3D
    if (look) {
      const made = makePenyaram(look)
      made.shape(0.38, 0, 0); made.cook(0.75, 1); cake = made.root
    } else {
      cake = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 12), std('#a5621c', 0.4))
      cake.scale.y = 0.3
    }
    cake.position.set(x, y + 0.03, z); cake.rotation.y = i * 1.7
    g.add(cake)
  })
  return shadowed(g)
}
