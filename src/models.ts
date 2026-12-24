import * as THREE from 'three'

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

export function makeBowl() {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= 24; i++) { const y = (i / 24) * BOWL_H; pts.push(new THREE.Vector2(bowlRadiusAt(y), y + 0.03)) }
  pts.push(new THREE.Vector2(BOWL_R + 0.07, BOWL_H + 0.06), new THREE.Vector2(BOWL_R + 0.13, BOWL_H + 0.01))
  for (let i = 20; i >= 0; i--) { const y = (i / 24) * BOWL_H; pts.push(new THREE.Vector2(bowlRadiusAt(y) * 1.03 + 0.09, y)) }
  const grain = canvasTexture(512, 128, (c) => {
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
