// Cooking model, free of rendering so it can be tested and tuned on its own.
// Water is measured in bowls' worth of slurry: 1 means as much hot water as slurry.

export const KETTLE_CAPACITY = 3
export const WATER_GOOD: readonly [number, number] = [1.6, 2.3]
export const HEAT_GOOD: readonly [number, number] = [66, 82]
const ROOM = 28
const COOKS_ABOVE = 60
const MAX_POUR = 0.3

export type Goo = {
  water: number
  temp: number
  kettleTemp: number
  cook: number
  lumps: number
  stir: number
  spill: number
  time: number
}

export type Hint = 'start' | 'stir' | 'pour' | 'cold' | 'enough' | 'fast' | 'keep' | 'ready'

export const newGoo = (): Goo => ({
  water: 0, temp: ROOM, kettleTemp: 98, cook: 0, lumps: 0.12, stir: 0, spill: 0, time: 0,
})

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

/** pour is 0..1 from the slider. speed is stirring in brisk turns per second. */
export function step(g: Goo, dt: number, pour: number, speed: number): void {
  g.time += dt
  g.stir += (clamp(speed) - g.stir) * Math.min(1, dt * 4)
  g.kettleTemp -= (g.kettleTemp - ROOM) * 0.0025 * dt

  const added = Math.min(pour * MAX_POUR * dt, KETTLE_CAPACITY - g.water)
  if (added > 0) {
    const mass = 1 + g.water
    g.temp = (mass * g.temp + added * g.kettleTemp) / (mass + added)
    g.water += added
    g.lumps += added * (1 - g.stir) * 0.55
  }
  g.temp -= (g.temp - ROOM) * 0.008 * dt

  const cooked = clamp((g.temp - COOKS_ABOVE) / 12) * 0.1 * (0.35 + 0.65 * g.stir) * dt
  g.cook = clamp(g.cook + cooked)
  g.lumps += cooked * (1 - g.stir) * 1.1
  g.lumps = clamp(g.lumps - g.stir * 0.022 * (1 - g.cook * 0.6) * dt)

  if (speed > 2.2) g.spill = clamp(g.spill + (speed - 2.2) * 0.05 * dt)
}

/** 0 is liquid, 1 is thick, stretchy ambuyat. */
export function thickness(g: Goo): number {
  const thin = clamp((g.water - WATER_GOOD[1]) / 1.2)
  return g.cook * (1 - 0.7 * thin)
}

export const isReady = (g: Goo) => g.cook > 0.85

export function hint(g: Goo, pour: number, speed: number): Hint {
  if (g.water < 0.02 && pour === 0) return 'start'
  if (speed > 2.4) return 'fast'
  if (isReady(g)) return 'ready'
  if (g.stir < 0.25) return 'stir'
  if (g.water > WATER_GOOD[1] && pour > 0) return 'enough'
  if (g.temp < COOKS_ABOVE + 3) return g.water > 1 ? 'cold' : pour < 0.35 ? 'pour' : 'keep'
  return 'keep'
}

export type Verdict = 'raw' | 'runny' | 'stiff' | 'lumpy' | 'messy' | 'good' | 'perfect'
export type Score = { texture: number; smooth: number; total: number; quality: number; verdict: Verdict }

export function score(g: Goo): Score {
  const under = clamp((WATER_GOOD[0] - g.water) / 1)
  const over = clamp((g.water - WATER_GOOD[1]) / 0.9)
  const texture = clamp(Math.min(1, g.cook / 0.9) - under * 0.5 - over * 0.7)
  // Lumps only form as it cooks, so raw slurry gets no credit for being smooth.
  const smooth = clamp(1 - g.lumps * 1.7 - g.spill * 0.8) * clamp(g.cook / 0.55)
  // Raw starch with no lumps is still not ambuyat, so texture caps the total.
  const raw = Math.min(texture * 0.6 + smooth * 0.4, texture + 0.15)
  const stars = (v: number) => Math.max(1, Math.round(v * 5))
  const total = stars(raw)
  let verdict: Verdict = 'good'
  if (total === 5) verdict = 'perfect'
  else if (g.cook < 0.55) verdict = 'raw'
  else if (over > 0.25) verdict = 'runny'
  else if (under > 0.3) verdict = 'stiff'
  else if (g.spill > 0.25) verdict = 'messy'
  else if (smooth < 0.6) verdict = 'lumpy'
  return { texture: stars(texture), smooth: stars(smooth), total, quality: raw, verdict }
}
