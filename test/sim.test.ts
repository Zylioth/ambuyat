import test from 'node:test'
import assert from 'node:assert/strict'
import { newGoo, step, score, hint, thickness, KETTLE_CAPACITY } from '../src/dishes/ambuyat/sim.ts'
import { another, clock, points, meets, orderFor, plateFor, untilPlate, wonBadges } from '../src/rules.ts'

type Play = (t: number, water: number) => { pour: number; speed: number }
function play(seconds: number, how: Play) {
  const g = newGoo()
  for (let t = 0; t < seconds; t += 1 / 60) {
    const { pour, speed } = how(t, g.water)
    step(g, 1 / 60, pour, speed)
  }
  return g
}

test('good pour with steady stirring earns 5 stars within 45 seconds', () => {
  const g = play(45, (_, w) => ({ pour: w < 1.95 ? 0.7 : 0, speed: 1 }))
  assert.equal(score(g).total, 5, JSON.stringify(g))
  assert.equal(score(g).verdict, 'perfect')
})

test('pouring without stirring makes it lumpy', () => {
  const g = play(45, (_, w) => ({ pour: w < 1.95 ? 0.7 : 0, speed: 0 }))
  assert.ok(score(g).smooth <= 2, JSON.stringify(g))
})

test('a trickle never gets hot enough', () => {
  const g = play(45, () => ({ pour: 0.1, speed: 1 }))
  assert.equal(score(g).verdict, 'raw', JSON.stringify(g))
  assert.ok(score(g).total <= 2)
})

test('emptying the kettle makes it runny', () => {
  const g = play(45, () => ({ pour: 1, speed: 1 }))
  assert.equal(score(g).verdict, 'runny', JSON.stringify(g))
  assert.ok(g.water <= KETTLE_CAPACITY)
  assert.ok(thickness(g) < 0.7)
})

test('frantic stirring spills', () => {
  const g = play(45, (_, w) => ({ pour: w < 1.95 ? 0.7 : 0, speed: 3.6 }))
  assert.equal(score(g).verdict, 'messy', JSON.stringify(g))
})

test('stopping at once is raw, and the first hint is to start', () => {
  assert.equal(score(newGoo()).total, 1)
  assert.equal(hint(newGoo(), 0, 0), 'start')
})

test('nenek does not repeat a line twice in a row', () => {
  const lines = ['a', 'b', 'c'], heard = new Set<string>()
  let last: string | undefined
  for (let i = 0; i < 200; i++) { const now = another(lines, last); assert.notEqual(now, last); heard.add(last = now) }
  assert.equal(heard.size, 3)
  assert.equal(another(['only'], 'only'), 'only')
})

test('points reward quality first, then speed', () => {
  assert.equal(points('ambuyat', 1, 15), 1000)
  assert.equal(points('ambuyat', 1, 500), 700)
  assert.equal(points('ambuyat', 0, 5), 0)
  assert.ok(points('wajid', 0.5, 10) < points('wajid', 0.9, 500), 'fast and bad must lose to slow and good')
  assert.equal(clock(65.9), '1:05')
})

test("nenek's order changes every time, can be met, and wins plates", () => {
  assert.equal(new Set([0, 1, 2].map((d) => orderFor(d).dish)).size, 3)
  for (let d = 0; d < 9; d++) {
    const o = orderFor(d)
    assert.ok(meets(o, o.dish, 5, 1000, 20))
    assert.ok(!meets(o, o.dish, 1, 100, 500))
    assert.notDeepEqual(o, orderFor(d + 1))
  }
  assert.deepEqual([0, 1, 2, 3, 5, 7].map(plateFor), [0, 1, 1, 2, 3, 4])
  assert.deepEqual([0, 1, 3, 7, 9].map(untilPlate), [1, 2, 2, 0, 0])
})

test('badges are won for the right things', () => {
  const none = { ambuyat: 0, wajid: 0, panggang: 0 }, now = { dish: 'ambuyat', stars: 3, seconds: 40 } as const
  const k = { stars: { ...none, ambuyat: 3 }, points: { ...none, ambuyat: 500 }, orders: 0, heard: 0, now }
  assert.deepEqual(wonBadges(k), ['first'])
  assert.deepEqual(wonBadges({ ...k, now: { ...now, stars: 1 } }), ['first', 'scolded'])
  assert.deepEqual(wonBadges({ ...k, now: { ...now, stars: 4, seconds: 19.9 } }), ['first', 'fast'])
  assert.deepEqual(wonBadges({ ...k, now: { dish: 'wajid', stars: 4, seconds: 19 } }), ['first'])
  assert.deepEqual(wonBadges({ stars: { ambuyat: 5, wajid: 5, panggang: 5 }, points: { ...none, wajid: 950 }, orders: 7, heard: 5, now }), ['first', 'table', 'stars', 'points', 'orders', 'allScolds'])
})

test('raw slurry gets no credit for being smooth', () => {
  const g = newGoo()
  for (let i = 0; i < 300; i++) step(g, 1 / 60, 0.2, 1)
  assert.equal(score(g).smooth, 1)
})

test('five stars is always praised, even with one weaker point', () => {
  for (let w = 0.5; w < 3; w += 0.05) for (let spill = 0; spill < 0.6; spill += 0.05) {
    const r = score({ ...newGoo(), cook: 1, water: w, spill })
    assert.equal(r.total === 5, r.verdict === 'perfect', `water ${w}, spill ${spill}: ${r.verdict}`)
  }
})
