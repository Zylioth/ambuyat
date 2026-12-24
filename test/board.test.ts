import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { api, weekOf, type Env } from '../worker/index.ts'
import { nameFault } from '../worker/names.ts'

/** Stands in for Cloudflare's database, using the real table definitions. */
function server() {
  const sql = new DatabaseSync(':memory:')
  for (const file of ['0001_leaderboard', '0002_visits']) sql.exec(readFileSync(new URL(`../worker/migrations/${file}.sql`, import.meta.url), 'utf8'))
  const prepare = (text: string, values: any[] = []): any => ({
    bind: (...v: any[]) => prepare(text, v),
    first: async () => sql.prepare(text).get(...values) ?? null,
    all: async () => ({ results: sql.prepare(text).all(...values) }),
    run: async () => ({ meta: { changes: Number(sql.prepare(text).run(...values).changes) } }),
  })
  const env = { DB: { prepare, batch: async (all: any[]) => { for (const s of all) await s.run() } } } as unknown as Env
  const post = async (path: string, body: object, now: number) => {
    const r = await api(new Request(`https://x/api/${path}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }), env, now)
    return { status: r.status, ...(await r.json() as any) }
  }
  const board = async (dish: string, when: string, now: number, key = '') => (await (await api(new Request(`https://x/api/board?dish=${dish}&when=${when}`, { headers: { 'x-key': key } }), env, now)).json() as any).rows
  const cook = async (key: string, dish: string, quality: number, seconds: number, now: number) => post('score', { key, run: (await post('run', { dish }, now)).run, quality, seconds }, now + seconds * 1000)
  return { post, board, cook, sql, env }
}
const MON = Date.UTC(2026, 11, 20, 16) // Monday 21 December, midnight in Brunei

test('weeks turn over on Monday in Brunei', () => {
  assert.equal(weekOf(MON), weekOf(MON - 1) + 1)
  assert.equal(weekOf(MON), weekOf(MON + 7 * 864e5 - 1))
})

test('boards rank players, add up dishes, and reset weekly', async () => {
  const s = server(), a = (await s.post('name', { name: 'Awang' }, MON)).key, b = (await s.post('name', { name: 'Dayang' }, MON)).key
  assert.equal((await s.cook(a, 'ambuyat', 1, 20, MON)).score, 1000)
  assert.equal((await s.cook(b, 'ambuyat', 0.8, 20, MON)).place, 2)
  await s.cook(a, 'ambuyat', 0.2, 20, MON) // a worse score never replaces a better one
  await s.cook(b, 'wajid', 1, 60, MON)
  assert.deepEqual((await s.board('ambuyat', 'week', MON)).map((r: any) => [r.place, r.name, r.score]), [[1, 'Awang', 1000], [2, 'Dayang', 800]])
  assert.deepEqual((await s.board('all', 'week', MON, b)).map((r: any) => [r.name, r.score, r.me]), [['Dayang', 1800, true], ['Awang', 1000, false]])
  const next = MON + 7 * 864e5
  assert.equal((await s.board('all', 'week', next)).length, 0)
  assert.equal((await s.board('all', 'ever', next)).length, 2)
  await s.post('leave', { key: a }, next)
  assert.deepEqual((await s.board('all', 'ever', next)).map((r: any) => r.name), ['Dayang'])
})

test('someone outside the top ten still sees their own place', async () => {
  const s = server(); let key = ''
  for (let i = 0; i < 12; i++) { key = (await s.post('name', { name: `Cook ${'abcdefghijkl'[i]}` }, MON)).key; await s.cook(key, 'ambuyat', 1 - i * 0.05, 20, MON) }
  const rows = await s.board('ambuyat', 'week', MON, key)
  assert.equal(rows.length, 11)
  assert.deepEqual([rows[10].place, rows[10].me], [12, true])
})

test('impossible and repeated scores are refused', async () => {
  const s = server(), key = (await s.post('name', { name: 'Awang' }, MON)).key
  const run = async () => (await s.post('run', { dish: 'ambuyat' }, MON)).run
  assert.equal((await s.post('score', { key, run: await run(), quality: 1, seconds: 20 }, MON + 1000)).error, 'time', 'claims more time than has passed')
  assert.equal((await s.post('score', { key, run: await run(), quality: 1, seconds: 2 }, MON + 9000)).error, 'time', 'too fast')
  assert.equal((await s.post('score', { key, run: await run(), quality: 5, seconds: 20 }, MON + 30000)).error, 'score')
  assert.equal((await s.post('score', { key, run: 'made-up', quality: 1, seconds: 20 }, MON)).error, 'run')
  const once = await run()
  assert.equal((await s.post('score', { key, run: once, quality: 1, seconds: 20 }, MON + 20000)).score, 1000)
  assert.equal((await s.post('score', { key, run: once, quality: 1, seconds: 20 }, MON + 20000)).error, 'run')
  assert.equal((await s.post('score', { key: crypto.randomUUID(), run: await run(), quality: 1, seconds: 20 }, MON + 20000)).status, 403)
})

test('nicknames are unique, polite and can be changed', async () => {
  const s = server(), key = (await s.post('name', { name: 'Awang' }, MON)).key
  assert.equal((await s.post('name', { name: ' aWang.' }, MON)).error, 'taken')
  assert.deepEqual(await s.post('name', { key, name: 'Awang Besar' }, MON), { status: 200, key, name: 'Awang Besar' })
  for (const bad of ['fuck', 'F u c k', 'sh1t', 'fuuuck', 'Pukimak', 'si babi', 'Nenek']) assert.equal(nameFault(bad), 'rude', bad)
  for (const ok of ['Spesial', 'Grape', 'Ak. Ali', 'Nur-Ain', "Sya'ban", 'Cassie', 'Butterfly', 'محمد']) assert.equal(nameFault(ok), undefined, ok)
  assert.equal(nameFault('a'), 'length'); assert.equal(nameFault('<b>hi</b>'), 'letters'); assert.equal(nameFault('123'), 'letters')
})

test('visits are kept as daily totals with nothing personal', async () => {
  const s = server(), visit = async (body: object, agent: string, country: string, now: number) => (await api(new Request('https://x/api/visit', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', 'user-agent': agent, 'cf-ipcountry': country } }), s.env, now)).status
  await visit({ from: 'l.threads.com', first: true }, 'Mozilla (iPhone; CPU)', 'BN', MON)
  await visit({ from: 'threads', first: true }, 'Mozilla (iPhone; CPU)', 'BN', MON)
  await visit({ from: '<script>', first: 'x' }, 'Mozilla (Linux; Android 14)', 'nonsense', MON - 1)
  assert.equal(await visit({}, 'Mozilla (Windows)', 'MY', MON), 200)
  assert.deepEqual(s.sql.prepare('SELECT * FROM visits ORDER BY day, source').all().map((r) => Object.values(r)), [
    ['2026-12-20', 'other', '??', 'android', 0, 1], ['2026-12-21', 'direct', 'MY', 'computer', 0, 1], ['2026-12-21', 'threads', 'BN', 'iphone', 1, 2]])
})
