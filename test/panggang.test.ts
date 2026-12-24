import test from 'node:test'
import assert from 'node:assert/strict'
import { SLOTS, fan, flip, heatAt, move, newGrill, score, step, type Grill } from '../src/dishes/panggang/sim.ts'

const run = (g: Grill, seconds: number, each?: (t: number) => void) => { for (let t = 0; t < seconds; t += 1 / 60) { each?.(t); step(g, 1 / 60) } }

test('turning and serving on time gives a high score', () => {
  const g = newGrill()
  run(g, 60, () => {
    if (g.coals < 0.6) fan(g)
    for (const r of g.rolls) if (!r.served && r.char[r.side] > 0.72) { if (r.side === 0) flip(r); else r.served = true }
  })
  assert.ok(g.rolls.every((r) => r.served), 'all served within a minute')
  assert.ok(score(g).score > 0.95)
})
test('leaving rolls alone burns one side and leaves the other raw', () => {
  const g = newGrill()
  run(g, 60, () => { if (g.coals < 0.6) fan(g) })
  assert.ok(score(g).score < 0.3, String(score(g).score))
})
test('coals that are never fanned die down', () => { const g = newGrill(); run(g, 30); assert.ok(g.coals < 0.1) })
test('the middle is hottest', () => assert.ok(heatAt(2, 1) > heatAt(0, 1) && heatAt(0, 1) === heatAt(SLOTS - 1, 1)))
test('moving onto a taken slot swaps the two', () => {
  const g = newGrill(), [a, , c] = g.rolls
  move(g, a, 2)
  assert.deepEqual([a.slot, c.slot], [2, 0])
})
