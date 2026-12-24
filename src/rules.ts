import type { DishId } from './text.ts'

/** Cooking times in seconds: the first earns the full speed bonus, the second earns none. */
const PACE: Record<DishId, readonly [fast: number, slow: number]> = { ambuyat: [20, 60], wajid: [60, 150], panggang: [55, 140] }
/** Out of 1,000: 700 for quality and 300 for speed. A bad dish earns little for being fast. */
export function points(id: DishId, quality: number, seconds: number) {
  const [fast, slow] = PACE[id], speed = Math.min(1, Math.max(0, (slow - seconds) / (slow - fast)))
  return Math.round(Math.min(1, Math.max(0, quality)) * (700 + 300 * speed))
}
/** Nenek asks for one dish a day: a score to reach, or four stars before the time runs out. */
export type Order = { dish: DishId; score?: number; seconds?: number }
/** The day number on the player's own calendar. */
export const today = (now = new Date()) => Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5)
export function orderFor(day: number): Order {
  const dish = (['ambuyat', 'wajid', 'panggang'] as const)[day % 3], kind = Math.floor(day / 3) % 3
  if (kind === 1) { const [fast, slow] = PACE[dish]; return { dish, seconds: Math.round((fast + slow) / 10) * 5 } }
  return { dish, score: kind ? 850 : 750 }
}
export const meets = (o: Order, id: DishId, stars: number, score: number, seconds: number) =>
  o.dish === id && (o.score ? score >= o.score : stars >= 4 && seconds <= o.seconds!)
/** Orders needed for each new plate, after the first blue one. */
const PLATES = [1, 3, 7]
export const plateFor = (orders: number) => PLATES.filter((n) => orders >= n).length
/** How many more orders until the next plate, or 0 once they are all won. */
export const untilPlate = (orders: number) => Math.max(0, (PLATES.find((n) => n > orders) ?? orders) - orders)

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
