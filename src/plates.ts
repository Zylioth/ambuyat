/** Nenek's plates, seen from above: plates found in many homes. The menu and the 3D plates share these pictures. */
const TAU = Math.PI * 2
type Pen = CanvasRenderingContext2D

function disc(c: Pen, r: number, fill: string | CanvasGradient) { c.fillStyle = fill; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill() }
function band(c: Pen, r: number, width: number, colour: string) { c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke() }
function around(c: Pen, n: number, r: number, draw: (i: number) => void) {
  for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * TAU); c.translate(0, -r); draw(i); c.restore() }
}
function blob(c: Pen, x: number, y: number, w: number, h: number, turn: number, colour: string) { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, w, h, turn, 0, TAU); c.fill() }
function flower(c: Pen, size: number, petal: string, middle: string) {
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; blob(c, Math.sin(a) * size * 0.6, -Math.cos(a) * size * 0.6, size * 0.36, size * 0.5, a, petal) }
  blob(c, 0, 0, size * 0.28, size * 0.28, 0, middle)
}
function rooster(c: Pen) {
  for (const [x, y, turn] of [[-15, -9, -0.5], [-18, -3, -0.9], [-10, -13, -0.2]]) blob(c, x, y, 3.6, 11, turn, '#1d2b26')
  blob(c, 0, 0, 13, 8.5, 0.15, '#c8401f'); blob(c, 9, -8, 5, 9, 0.45, '#e08a2a'); blob(c, -2, -1, 7, 4.5, 0.3, '#7c2114')
  blob(c, 13, -16, 4.6, 4.6, 0, '#e08a2a'); blob(c, 12, -21, 4.4, 2.4, 0, '#d3202b'); blob(c, 16, -11, 1.8, 3, 0, '#d3202b')
  c.fillStyle = '#d99b1c'; c.beginPath(); c.moveTo(17, -18); c.lineTo(23, -15); c.lineTo(17, -13.5); c.fill()
  blob(c, 14, -17, 1, 1, 0, '#1b120c')
  c.strokeStyle = '#d99b1c'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-2, 8); c.lineTo(-3, 15); c.moveTo(4, 8); c.lineTo(5, 15); c.stroke()
}

const DRAW: ((c: Pen) => void)[] = [
  // White enamel with a blue rim.
  (c) => { disc(c, 126, '#f6f1e6'); band(c, 123, 6, '#1c4796') },
  // White glass with a ring of small flowers.
  (c) => {
    disc(c, 126, '#fbf8f1'); band(c, 123, 3, '#e6ddca')
    around(c, 10, 105, (i) => {
      blob(c, -14, 5, 3.4, 9, -1.1, '#6f9a58'); blob(c, 14, 5, 3.4, 9, 1.1, '#6f9a58')
      flower(c, i % 2 ? 10 : 14, i % 2 ? '#e9a13b' : '#d9573f', i % 2 ? '#8a4a1c' : '#f6d36b')
    })
  },
  // Orange glass, pressed with fine ribs.
  (c) => {
    const g = c.createRadialGradient(0, 0, 20, 0, 0, 126)
    g.addColorStop(0, '#dd8424'); g.addColorStop(0.68, '#cf7016'); g.addColorStop(0.76, '#a34c08'); g.addColorStop(0.95, '#d87a1b'); g.addColorStop(1, '#8f3f06')
    disc(c, 126, g)
    around(c, 60, 107, (i) => blob(c, 0, 0, 1.7, 14, 0.35, i % 2 ? 'rgba(255,205,120,.5)' : 'rgba(110,45,0,.35)'))
    band(c, 91, 2, 'rgba(255,215,140,.55)')
  },
  // Blue speckled enamel.
  (c) => {
    disc(c, 126, '#2c5f9e')
    let seed = 7; const next = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < 620; i++) { const a = next() * TAU, r = Math.sqrt(next()) * 118, s = 0.7 + next() * 1.7; blob(c, Math.cos(a) * r, Math.sin(a) * r, s, s, 0, '#e9f0f5') }
    band(c, 123, 6, '#16294a')
  },
  // The rooster plate.
  (c) => {
    disc(c, 126, '#f7f1e2'); band(c, 123, 4, '#7c3a1d')
    around(c, 8, 100, (i) => {
      if (i % 2) { blob(c, -13, 5, 4, 12, -1, '#2f6b3c'); blob(c, 13, 5, 4, 12, 1, '#2f6b3c'); flower(c, 13, '#d9476b', '#f3c14e') } else { c.scale(0.95, 0.95); rooster(c) }
    })
  },
]
export const PLATE_COUNT = DRAW.length

const made: HTMLCanvasElement[] = []
export function platePicture(n: number) {
  if (made[n]) return made[n]
  const cv = document.createElement('canvas'), size = 512
  cv.width = cv.height = size
  const c = cv.getContext('2d')!
  c.scale(size / 256, size / 256); c.translate(128, 128)
  DRAW[n](c)
  return made[n] = cv
}
