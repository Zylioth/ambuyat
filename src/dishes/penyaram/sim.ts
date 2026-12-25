// Batter, pouring and frying, free of rendering so it can be tested and tuned on its own.
import { AMOUNT_GOOD, amountScore } from '../../rules.ts'
import type { StepResult } from '../../steps.ts'

export const HEAT_GOOD: readonly [number, number] = [160, 185]
export const BROWN_GOOD: readonly [number, number] = [0.65, 0.85]
const ROOM = 30
const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** How far each of rice flour, wheat flour and syrup was filled, 0 to 1. */
export function batterScore(rice: number, wheat: number, syrup: number): StepResult {
  const each = [rice, wheat, syrup].map(amountScore)
  const score = (each[0] + each[1] + each[2]) / 3
  if (score === 1) return { score }
  if (each[2] <= each[0] && each[2] <= each[1]) return { score, fault: syrup > AMOUNT_GOOD[1] ? 'sticky' : 'flat' }
  const flour = each[0] < each[1] ? rice : wheat
  return { score, fault: flour > AMOUNT_GOOD[1] ? 'thick' : 'thin' }
}

/** Oil heads towards the temperature its flame can hold. */
export const heatOil = (temp: number, flame: number, dt: number) => temp + (ROOM + flame * 210 - temp) * Math.min(1, dt * 0.35)
export const heatScore = (temp: number) => clamp(1 - Math.max(HEAT_GOOD[0] - temp, temp - HEAT_GOOD[1], 0) / 40)

/** size is how much batter went in, wobble how far the finger strayed while pouring. */
export function pourScore(size: number, wobble: number, temp: number): StepResult {
  const heat = heatScore(temp), round = clamp(1 - (wobble - 0.12) / 0.7), amount = amountScore(size)
  const score = heat * 0.4 + round * 0.3 + amount * 0.3
  const worst = Math.min(heat, round, amount)
  const fault = worst === 1 ? undefined : heat === worst ? (temp < HEAT_GOOD[0] ? 'cold' : 'hot') : round === worst ? 'lopsided' : 'size'
  return { score, fault }
}

export type Fry = { temp: number; brown: number; puff: number }
/** Frying colours it, and hot oil splashed over the middle makes it rise. */
export function fry(f: Fry, dt: number, flame: number): void {
  f.temp = heatOil(f.temp, flame, dt)
  f.brown = Math.min(1.3, f.brown + Math.max(0, f.temp - 105) / 70 * 0.075 * dt)
}
export function splash(f: Fry): void {
  if (f.temp > 135 && f.brown < 1) f.puff = Math.min(1, f.puff + 0.17)
}
export function fryScore(f: Fry): StepResult {
  const colour = clamp(1 - Math.max(BROWN_GOOD[0] - f.brown, f.brown - BROWN_GOOD[1], 0) / 0.3)
  const score = colour * 0.55 + f.puff * 0.45
  const fault = score > 0.99 ? undefined : f.puff < colour ? 'flat' : f.brown < BROWN_GOOD[0] ? 'pale' : 'burnt'
  return { score, fault }
}
