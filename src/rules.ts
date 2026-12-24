import type { DishId } from './text.ts'

/** Cooking times in seconds: the first earns the full speed bonus, the second earns none. */
const PACE: Record<DishId, readonly [fast: number, slow: number]> = { ambuyat: [20, 60], wajid: [60, 150], panggang: [55, 140] }
/** Out of 1,000: 700 for quality and 300 for speed. A bad dish earns little for being fast. */
export function points(id: DishId, quality: number, seconds: number) {
  const [fast, slow] = PACE[id], speed = Math.min(1, Math.max(0, (slow - seconds) / (slow - fast)))
  return Math.round(Math.min(1, Math.max(0, quality)) * (700 + 300 * speed))
}
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

/** How much to spoon on: the green zone, shared by wajid rice and pulut panggang filling. */
export const AMOUNT_GOOD: readonly [number, number] = [0.5, 0.75]
export function amountScore(amount: number) {
  if (amount < AMOUNT_GOOD[0]) return Math.max(0, 1 - (AMOUNT_GOOD[0] - amount) / 0.4)
  if (amount > AMOUNT_GOOD[1]) return Math.max(0, 1 - (amount - AMOUNT_GOOD[1]) / 0.3)
  return 1
}

/** Picks one at random, but never the same one twice in a row when there is a choice. */
export function another<T>(from: readonly T[], last?: T): T {
  const fresh = from.length > 1 ? from.filter((x) => x !== last) : from
  return fresh[Math.floor(Math.random() * fresh.length)]
}
