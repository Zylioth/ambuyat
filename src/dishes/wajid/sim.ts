// Caramel and coating rules, free of rendering so they can be tested and tuned on their own.

export const HEAT_GOOD: readonly [number, number] = [98, 130]
export const COLOUR_GOOD: readonly [number, number] = [0.68, 0.9]
export type Rice = 'pulut' | 'jawa'

export type Caramel = { temp: number; brown: number; burn: number; stir: number }
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

export const newCaramel = (): Caramel => ({ temp: 40, brown: 0, burn: 0, stir: 0 })

/** flame is 0..1. speed is stirring in comfortable turns per second. */
export function cook(c: Caramel, dt: number, flame: number, speed: number) {
  c.stir += (clamp(speed) - c.stir) * Math.min(1, dt * 4)
  c.temp += (35 + flame * 150 - c.temp) * 0.4 * dt
  c.brown = clamp(c.brown + clamp((c.temp - 85) / 30, 0, 1.6) * 0.042 * dt, 0, 1.3)
  if (c.temp > 135) c.burn += ((c.temp - 135) / 40) * 0.09 * dt
  // Sugar catches on the bottom when nobody stirs.
  if (c.temp > 98) c.burn += (1 - c.stir) * 0.022 * dt
  if (c.brown > 1) c.burn += 0.05 * dt
  c.burn = clamp(c.burn)
}

export function caramelScore(c: Caramel): { score: number; fault: 'burnt' | 'pale' } {
  const under = clamp((COLOUR_GOOD[0] - c.brown) / 0.5), over = clamp((c.brown - COLOUR_GOOD[1]) / 0.3)
  return { score: clamp(1 - under - over * 0.8 - Math.max(0, c.burn - 0.05) * 1.6), fault: under > 0 ? 'pale' : 'burnt' }
}

/** Fine beras Jawa grains drink the caramel faster than beras pulut. Caramel stiffens as it cools. */
export const coatSpeed = (rice: Rice, seconds: number) => (rice === 'jawa' ? 1.35 : 1) * Math.max(0.45, 1 - seconds / 50)
