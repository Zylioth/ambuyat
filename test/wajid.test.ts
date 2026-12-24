import test from 'node:test'
import assert from 'node:assert/strict'
import { COLOUR_GOOD, caramelScore, coatSpeed, cook, newCaramel } from '../src/dishes/wajid/sim.ts'
import { amountScore } from '../src/rules.ts'

function make(seconds: number, flame: number, speed: number, stop = 9) {
  const c = newCaramel()
  let t = 0
  for (; t < seconds && c.brown < stop; t += 1 / 60) cook(c, 1 / 60, flame, speed)
  return { c, t }
}
test('medium flame and steady stirring makes good caramel in under 40 seconds', () => {
  const { c, t } = make(60, 0.5, 1, 0.78)
  assert.ok(t < 40, `${t}s`)
  assert.ok(caramelScore(c).score > 0.95, JSON.stringify(c))
})
test('full flame burns it', () => {
  const { c } = make(25, 1, 1)
  assert.ok(caramelScore(c).score < 0.5, JSON.stringify(c)); assert.equal(caramelScore(c).fault, 'burnt')
})
test('no stirring makes it catch', () => assert.ok(caramelScore(make(60, 0.5, 0, 0.78).c).score < 0.75))
test('low flame stays pale', () => {
  const { c } = make(40, 0.3, 1)
  assert.ok(c.brown < COLOUR_GOOD[0]); assert.equal(caramelScore(c).fault, 'pale')
})
test('fine rice coats faster, and cooling slows both', () => {
  assert.ok(coatSpeed('jawa', 0) > coatSpeed('pulut', 0)); assert.ok(coatSpeed('pulut', 30) < coatSpeed('pulut', 0))
})
test('too much or too little rice costs marks', () => assert.ok(amountScore(0.6) === 1 && amountScore(0.2) < 0.5 && amountScore(1) < 0.5))
