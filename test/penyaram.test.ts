import assert from 'node:assert/strict'
import { test } from 'node:test'
import { batterScore, fry, fryScore, heatOil, pourScore, splash, type Fry } from '../src/dishes/penyaram/sim.ts'

test('batter wants every cup at the line', () => {
  assert.deepEqual(batterScore(0.6, 0.6, 0.6), { score: 1 })
  assert.equal(batterScore(0.6, 0.6, 1).fault, 'sticky')
  assert.equal(batterScore(0.6, 0.6, 0.2).fault, 'flat')
  assert.equal(batterScore(1, 0.6, 0.6).fault, 'thick')
  assert.equal(batterScore(0.2, 0.6, 0.6).fault, 'thin')
})

test('a good pour is hot, steady and the right size', () => {
  assert.equal(pourScore(0.6, 0.05, 172).score, 1)
  assert.equal(pourScore(0.6, 0.05, 90).fault, 'cold')
  assert.equal(pourScore(0.6, 0.05, 230).fault, 'hot')
  assert.equal(pourScore(0.6, 0.9, 172).fault, 'lopsided')
  assert.equal(pourScore(1, 0.05, 172).fault, 'size')
})

test('the right flame settles in the green zone', () => {
  let temp = 30
  for (let i = 0; i < 60 * 20; i++) temp = heatOil(temp, 0.7, 1 / 60)
  assert.ok(temp > 160 && temp < 185, String(temp))
})

test('splashing and lifting on time wins', () => {
  const f: Fry = { temp: 172, brown: 0, puff: 0 }
  let t = 0
  while (f.brown < 0.75) { fry(f, 1 / 60, 0.7); if ((t += 1) % 60 === 0) splash(f) }
  assert.deepEqual(fryScore(f), { score: 1, fault: undefined })
  assert.ok(t / 60 > 6 && t / 60 < 20, `takes ${t / 60}s`)
  assert.equal(fryScore({ temp: 172, brown: 0.75, puff: 0 }).fault, 'flat')
  assert.equal(fryScore({ temp: 172, brown: 0.3, puff: 1 }).fault, 'pale')
  assert.equal(fryScore({ temp: 172, brown: 1.2, puff: 1 }).fault, 'burnt')
})
