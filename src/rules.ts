/** How much to spoon on: the green zone, shared by wajid rice and pulut panggang filling. */
export const AMOUNT_GOOD: readonly [number, number] = [0.5, 0.75]
export function amountScore(amount: number) {
  if (amount < AMOUNT_GOOD[0]) return Math.max(0, 1 - (AMOUNT_GOOD[0] - amount) / 0.4)
  if (amount > AMOUNT_GOOD[1]) return Math.max(0, 1 - (amount - AMOUNT_GOOD[1]) / 0.3)
  return 1
}
