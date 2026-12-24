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
