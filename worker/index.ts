import { points } from '../src/rules.ts'
import { nameFault, plain, tidy } from './names.ts'

type Statement = { bind(...values: unknown[]): Statement; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { changes: number } }> }
type Database = { prepare(sql: string): Statement; batch(all: Statement[]): Promise<unknown> }
export type Env = { DB: Database; ASSETS: { fetch(req: Request): Promise<Response> }; LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> } }

const DISHES = ['ambuyat', 'wajid', 'panggang', 'penyaram'] as const
type Dish = (typeof DISHES)[number]
const isDish = (d: unknown): d is Dish => DISHES.includes(d as Dish)
/** Nobody can finish a dish faster than this, in seconds. */
const FASTEST: Record<Dish, number> = { ambuyat: 15, wajid: 25, panggang: 25, penyaram: 18 }
/** The phone's clock starts a moment before the server hears about it. */
const SLACK = 8
const DAY = 864e5

/** Weeks start on Monday at midnight in Brunei. */
export const weekOf = (now: number) => Math.floor((Math.floor((now + 8 * 36e5) / DAY) + 3) / 7)

/** Where a visitor came from: the "from" tag on a shared link, or else the site they were on. */
const SOURCES = ['threads', 'instagram', 'facebook', 'whatsapp', 'discord', 'tiktok', 'reddit', 'telegram', 'google', 'poster', 'video', 'share']
function sourceOf(from: unknown) {
  if (typeof from !== 'string' || !from) return 'direct'
  return SOURCES.find((s) => from.toLowerCase().includes(s)) ?? 'other'
}
const deviceOf = (agent: string) => /iPhone|iPad/.test(agent) ? 'iphone' : /Android/.test(agent) ? 'android' : 'computer'

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const refuse = (error: string, status = 400) => reply({ error }, status)
async function idOf(key: unknown) {
  if (typeof key !== 'string' || !/^[0-9a-f-]{36}$/.test(key)) return ''
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** The name scores are filed under. Ambuyat gained new steps in 1.2, so it starts a fresh board and the old scores stay unlisted. */
const filed = (dish: string) => (dish === 'ambuyat' ? 'ambuyat2' : dish)
/** The top ten, plus the asking player's own place. "all" adds up the best of each dish. */
async function board(db: Database, dish: string, week: number, me: string) {
  const { results } = await db.prepare(`
    WITH best AS (SELECT player, dish, MAX(score) AS s, MIN(at) AS at FROM scores WHERE (?1 = 0 OR week = ?1) AND ((?2 = 'all' AND dish != 'ambuyat') OR dish = ?2) GROUP BY player, dish),
    placed AS (SELECT player, SUM(s) AS score, ROW_NUMBER() OVER (ORDER BY SUM(s) DESC, MAX(at), player) AS place FROM best GROUP BY player)
    SELECT place, score, name, player = ?3 AS me FROM placed JOIN players ON players.id = player WHERE place <= 10 OR player = ?3 ORDER BY place`)
    .bind(week, filed(dish), me).all<{ place: number; score: number; name: string; me: number }>()
  return results.map((r) => ({ ...r, me: !!r.me }))
}

export async function api(req: Request, env: Env, now = Date.now()): Promise<Response> {
  const url = new URL(req.url), db = env.DB, path = url.pathname
  // Phones on one mobile network can share an address, so this is generous.
  if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') ?? '' })).success) return refuse('busy', 429)

  if (path === '/api/board' && req.method === 'GET') {
    const dish = url.searchParams.get('dish') ?? 'all'
    if (dish !== 'all' && !isDish(dish)) return refuse('dish')
    return reply({ rows: await board(db, dish, url.searchParams.get('when') === 'ever' ? 0 : weekOf(now), await idOf(req.headers.get('x-key'))) })
  }
  if (req.method !== 'POST') return refuse('unknown', 404)
  // Other websites cannot send this type without the browser asking first, and it is never allowed.
  if (!req.headers.get('content-type')?.startsWith('application/json')) return refuse('type', 415)
  const text = await req.text()
  if (text.length > 1000) return refuse('size', 413)
  let body: Record<string, unknown>
  try { body = Object(JSON.parse(text)) } catch { return refuse('json') }

  if (path === '/api/visit') {
    const place = req.headers.get('cf-ipcountry') ?? '', day = new Date(now + 8 * 36e5).toISOString().slice(0, 10)
    await db.prepare('INSERT INTO visits (day, source, country, device, first, count) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET count = count + 1')
      .bind(day, sourceOf(body.from), /^[A-Z]{2}$/.test(place) ? place : '??', deviceOf(req.headers.get('user-agent') ?? ''), body.first === true ? 1 : 0).run()
    return reply({ ok: true })
  }
  if (path === '/api/run') {
    if (!isDish(body.dish)) return refuse('dish')
    const run = crypto.randomUUID()
    await db.batch([
      db.prepare('DELETE FROM runs WHERE started < ?').bind(now - DAY),
      db.prepare('INSERT INTO runs (id, dish, started) VALUES (?, ?, ?)').bind(run, body.dish, now),
    ])
    return reply({ run })
  }
  if (path === '/api/name') {
    const name = tidy(body.name), fault = nameFault(name)
    if (fault) return refuse(fault)
    const old = await idOf(body.key), known = old && await db.prepare('SELECT id FROM players WHERE id = ?').bind(old).first()
    const key = known ? body.key : crypto.randomUUID()
    try {
      if (known) await db.prepare('UPDATE players SET name = ?, plain = ? WHERE id = ?').bind(name, plain(name), old).run()
      else await db.prepare('INSERT INTO players (id, name, plain, joined) VALUES (?, ?, ?, ?)').bind(await idOf(key), name, plain(name), now).run()
    } catch (e) {
      if (String(e).includes('UNIQUE')) return refuse('taken', 409)
      throw e
    }
    return reply({ key, name })
  }

  const id = await idOf(body.key)
  if (!id || !(await db.prepare('SELECT id FROM players WHERE id = ?').bind(id).first())) return refuse('player', 403)
  if (path === '/api/leave') {
    await db.batch([db.prepare('DELETE FROM scores WHERE player = ?').bind(id), db.prepare('DELETE FROM players WHERE id = ?').bind(id)])
    return reply({ ok: true })
  }
  if (path === '/api/score') {
    const { quality, seconds } = body
    if (typeof quality !== 'number' || !(quality >= 0 && quality <= 1) || typeof seconds !== 'number' || !(seconds > 0 && seconds < 86400)) return refuse('score')
    // Taking the session away as it is read means it can only ever count once.
    const run = await db.prepare('DELETE FROM runs WHERE id = ? RETURNING dish, started').bind(String(body.run)).first<{ dish: Dish; started: number }>()
    if (!run) return refuse('run')
    if (seconds < FASTEST[run.dish] || seconds > (now - run.started) / 1000 + SLACK) return refuse('time')
    const score = points(run.dish, quality, seconds), week = weekOf(now)
    if (score > 0) await db.prepare(`INSERT INTO scores (player, dish, week, score, seconds, at) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (player, dish, week) DO UPDATE SET score = excluded.score, seconds = excluded.seconds, at = excluded.at WHERE excluded.score > scores.score`).bind(id, filed(run.dish), week, score, seconds, now).run()
    return reply({ score, place: (await board(db, run.dish, week, id)).find((r) => r.me)?.place })
  }
  return refuse('unknown', 404)
}

export default {
  async fetch(req: Request, env: Env) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(req)
    try { return await api(req, env) } catch (e) { console.error(e); return refuse('server', 500) }
  },
}
