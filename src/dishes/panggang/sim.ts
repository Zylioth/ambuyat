// Grill rules, free of rendering so they can be tested and tuned on their own.

export const SLOTS = 5
export const COALS_GOOD: readonly [number, number] = [0.5, 0.8]
export const CHAR_GOOD: readonly [number, number] = [0.55, 0.92]

export type Roll = { slot: number; side: 0 | 1; char: [number, number]; served: boolean }
export type Grill = { coals: number; rolls: Roll[] }

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

export const newGrill = (): Grill => ({
  coals: 0.6,
  rolls: Array.from({ length: SLOTS }, (_, slot) => ({ slot, side: 0, char: [0, 0], served: false })),
})

/** The middle of the grill is hottest and the ends are gentle. */
export const heatAt = (slot: number, coals: number) => coals * (1 - 0.22 * Math.abs(slot - (SLOTS - 1) / 2))

export function step(g: Grill, dt: number) {
  g.coals = clamp(g.coals - dt * 0.022)
  for (const r of g.rolls) if (!r.served) r.char[r.side] = clamp(r.char[r.side] + heatAt(r.slot, g.coals) ** 1.5 * 0.13 * dt, 0, 1.4)
}

export const fan = (g: Grill) => { g.coals = clamp(g.coals + 0.09) }
export const flip = (r: Roll) => { r.side = r.side ? 0 : 1 }

/** Moves a roll to a slot. Whatever was there swaps back. */
export function move(g: Grill, r: Roll, slot: number) {
  const other = g.rolls.find((o) => o !== r && !o.served && o.slot === slot)
  if (other) other.slot = r.slot
  r.slot = slot
}

export function sideScore(char: number) {
  if (char < CHAR_GOOD[0]) return clamp(char / CHAR_GOOD[0]) ** 1.5
  if (char > CHAR_GOOD[1]) return clamp(1 - (char - CHAR_GOOD[1]) / 0.35)
  return 1
}

export function score(g: Grill): { score: number; fault: 'burnt' | 'raw' } {
  const sides = g.rolls.flatMap((r) => r.char)
  const burnt = sides.filter((c) => c > CHAR_GOOD[1]).length, raw = sides.filter((c) => c < CHAR_GOOD[0]).length
  return { score: sides.reduce((sum, c) => sum + sideScore(c), 0) / sides.length, fault: burnt >= raw ? 'burnt' : 'raw' }
}
