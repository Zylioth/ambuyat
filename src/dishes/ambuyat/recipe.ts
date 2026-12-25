// Scoring for the steps around the pot, free of rendering so it can be tested.
import { AMOUNT_GOOD, amountScore } from '../../rules.ts'
import type { StepResult } from '../../steps.ts'

export const CHILLIES_GOOD: readonly [number, number] = [3, 5]
export const CHILLIES_MOST = 8
export const WIND_GOOD: readonly [number, number] = [0.6, 0.85]
const clamp = (v: number) => Math.min(1, Math.max(0, v))

export function cacahScore(chillies: number, lime: number): StepResult {
  const [low, high] = CHILLIES_GOOD
  const spice = clamp(1 - Math.max(low - chillies, chillies - high, 0) * 0.3)
  const sour = amountScore(lime)
  const score = (spice + sour) / 2
  if (spice <= sour) return { score, fault: spice === 1 ? undefined : chillies < low ? 'bland' : 'spicy' }
  return { score, fault: lime > AMOUNT_GOOD[1] ? 'sour' : 'bland' }
}

/** wound is how full the candas is, flung what flew off from twirling too fast, thick how well the ambuyat holds on. */
export function gulungScore(wound: number, flung: number, thick: number): StepResult {
  const small = clamp((WIND_GOOD[0] - wound) / 0.5), big = clamp((wound - WIND_GOOD[1]) / 0.15)
  const holds = clamp(thick / 0.7)
  const score = clamp(1 - small - big * 0.7 - flung) * holds
  return { score, fault: score > 0.99 ? undefined : small > big && small > 0 ? 'small' : 'drip' }
}

export function dipScore(amount: number): StepResult {
  const score = amountScore(amount)
  return { score, fault: score === 1 ? undefined : amount < AMOUNT_GOOD[0] ? 'dry' : 'soggy' }
}

/** Cacah, pot, twirl, dip. The pot counts for half, and no side step can rescue raw ambuyat. */
const WEIGHTS = [0.2, 0.5, 0.15, 0.15]
export function judge(results: StepResult[]) {
  const pot = results[1]
  const sum = results.reduce((all, r, i) => all + r.score * WEIGHTS[i], 0)
  const total = pot.score < 0.6 ? Math.min(sum, pot.score + 0.2) : sum
  const stars = Math.max(1, Math.round(total * 5))
  const worst = pot.score < 0.6 ? pot : results.reduce((a, b) => (b.score < a.score ? b : a))
  const key = stars === 5 ? 'perfect' : worst.score < 0.6 && worst.fault ? worst.fault : 'good'
  return { total, stars, key }
}
