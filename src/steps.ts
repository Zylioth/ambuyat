import type { Framing } from './kitchen.ts'
import * as THREE from 'three'
import type { Dish, DishHost, Key, Result, TouchPhase } from './dish.ts'
import { freeMemory } from './kitchen.ts'
import { CAT_AFTER, Cat, planRaid } from './cat.ts'
import { button } from './hud.ts'
import { t } from './text.ts'

/** One stage of a recipe. It builds its own 3D scene and controls, and ends by calling finish. */
export interface Step {
  root: THREE.Object3D
  label: string
  frame(dt: number, time: number): void
  touch(x: number, y: number, phase: TouchPhase): void
  key(key: Key | null): void
  hint(): string
  /** Where the camera stands, if this step needs it closer than usual. */
  framing?: Framing
}
export type StepHost = DishHost & { /** Ends the step with a score from 0 to 1. */ finish(score: number, fault?: string): void }
export type StepResult = { score: number; fault?: string }

const PAUSE = 0.7
/** How long a poor step waits, so nenek can be heard and the step can be redone. */
const RETRY_PAUSE = 2.8
/** From this score a step counts towards a run of good ones; under BAD nenek says what went wrong. */
const GOOD = 0.7, BAD = 0.6
/** Nenek praises this many good steps in a row, and the game waits for her to finish. */
const PRAISED = 3, PRAISE_PAUSE = 3.2
/** Her two ways of saying it, taken in turns. */
const PRAISES = ['clever', 'bagus']
let praises = 0

/** Runs an opening choice, then each step in order, then scores the lot. */
export function steppedDish<C extends string>(host: DishHost, plan: {
  /** A choice to make before the first step. Without one, the first step starts at once. */
  question?: string
  choices?: { id: C; label: string }[]
  /** Shown behind the opening choice. */
  cover?: () => THREE.Object3D
  /** Nenek's lines by fault, the title first, for speaking up as soon as a step goes wrong. */
  verdicts?: Record<string, readonly string[]>
  /** Faults she has a recording for. */
  voiced?: readonly string[]
  steps: { name: string; make: (host: StepHost, choice: C) => Step }[]
  /** For state the steps pass along: saves it as a step starts, and returns how to put it back for a retry. */
  keep?: () => () => void
  judge: (results: StepResult[]) => Result
}): Dish {
  const root = new THREE.Group()
  let step: Step | null = null, index = -1, choice = plan.choices?.[0].id as C
  const pop = document.createElement('p')
  pop.className = 'cheer'
  pop.setAttribute('role', 'status')
  let results: StepResult[] = [], leaving = 0, done: Result | null = null
  /** Good steps in a row, and what nenek is saying about the one just finished. */
  let streak = 0, said: string | undefined
  /** The oyen: the step it visits, what nenek says about it, and whether it got its bite or was chased off. */
  let cat: Cat | null = null, raidAt = -1, begun = false, since = 0, bitten = false, shooed = false
  let catLine: string | undefined, catTalk = 0
  const noCat = () => { cat?.remove(); cat = null; catLine = undefined; catTalk = 0 }
  const talk = (line: string, seconds: number) => { catLine = line; catTalk = seconds }

  const swap = (view: THREE.Object3D) => {
    for (const old of [...root.children]) { root.remove(old); freeMemory(old) }
    root.add(view)
  }
  const progress = document.createElement('ol')
  progress.className = 'steps'
  const showProgress = () => {
    progress.replaceChildren(...plan.steps.map(({ name }, i) => {
      const li = document.createElement('li')
      li.textContent = name
      if (i < index) li.className = 'past'
      if (i === index) li.setAttribute('aria-current', 'step')
      return li
    }))
  }

  function choose() {
    step = null; index = -1; results = []; leaving = 0; done = null; streak = 0; said = undefined
    noCat(); raidAt = planRaid(plan.steps.length); begun = false; shooed = false
    pop.remove()
    if (!plan.choices) return go(0)
    swap(plan.cover!())
    host.gauges.replaceChildren(); host.controls.replaceChildren(...plan.choices.map((c) =>
      button(c.label, () => { choice = c.id; host.begin(); go(0) }).el))
  }
  function go(next: number) {
    index = next
    said = undefined
    since = 0; bitten = false
    const mine = next, undo = plan.keep?.()
    host.gauges.replaceChildren(); host.controls.replaceChildren()
    step = plan.steps[next].make({
      ...host,
      begin() { begun = true; host.begin() },
      finish(score, fault) {
        if (index !== mine || leaving) return
        // Finishing in time sends the cat off; a bite already taken costs a star.
        cat?.flee()
        const kept = Math.min(1, Math.max(0, score - (bitten ? 0.2 : 0))), before = streak
        results.push({ score: kept, fault })
        leaving = PAUSE
        streak = kept >= GOOD ? streak + 1 : 0
        if (streak) {
          const word = t().ambuyat.cheers[kept >= 0.9 ? 'perfect' : 'good']
          pop.textContent = streak > 1 ? `${word} x${streak}` : word
          document.body.append(pop)
          leaving = PAUSE * 1.6
          if (streak === PRAISED) { void host.sound.say(PRAISES[praises++ % PRAISES.length]); leaving = PRAISE_PAUSE }
        }
        for (const b of host.controls.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button,input')) b.disabled = true
        host.sound.play('leaf')
        if (kept < BAD && fault) {
          said = plan.verdicts?.[fault]?.[1]
          if (said) leaving = RETRY_PAUSE
          // After the last step the result card does the talking.
          if (mine + 1 < plan.steps.length && plan.voiced?.includes(fault)) void host.sound.say(fault)
        }
        if (stars(kept) < 3) {
          leaving = RETRY_PAUSE
          host.controls.replaceChildren(button(t().ui.retry, () => {
            if (index !== mine) return
            results.pop()
            streak = before
            leaving = 0
            void host.sound.say('again')
            undo?.()
            go(mine)
          }, false).el)
        }
      },
    }, choice)
    showProgress()
    host.gauges.prepend(progress)
    swap(step.root)
    host.kitchen.aim(step.framing)
  }
  host.kitchen.aim()
  choose()

  return {
    root,
    label: () => step?.label ?? plan.question!,
    hint: () => said ?? catLine ?? step?.hint() ?? plan.question!,
    saying: () => said ?? catLine,
    touch(x, y, phase) { if (phase === 'down' && step) { begun = true; host.begin() }; if (!leaving) step?.touch(x, y, phase) },
    key(key) { if (key && step) { begun = true; host.begin() }; if (!leaving || !key) step?.key(key) },
    frame(dt, time) {
      step?.frame(dt, time)
      if (begun && index === raidAt && !leaving && (since += dt) > CAT_AFTER) {
        raidAt = -1
        cat = new Cat()
        talk(t().ui.catHere, 3)
        void host.sound.meow('mew'); void host.sound.say('cathere')
      }
      const news = cat?.frame(dt)
      if (news === 'shooed') { shooed = true; talk(t().ui.catGone, 3); void host.sound.meow('yowl'); void host.sound.say('catgone') }
      if (news === 'stole') { bitten = true; talk(t().ui.catStole, 3); void host.sound.meow('chomp'); void host.sound.say('catstole') }
      if (catTalk > 0 && (catTalk -= dt) <= 0) catLine = undefined
      if (leaving && (leaving -= dt) <= 0) {
        leaving = 0
        pop.remove()
        if (index + 1 < plan.steps.length) go(index + 1)
        else if (!done) { done = plan.judge(results); index = plan.steps.length; host.controls.replaceChildren(); showProgress() }
      }
    },
    result() { const r = done; if (!r) return r; done = null; leaving = 0; noCat(); return { ...r, shooed } },
    reset: choose,
    dispose() { noCat(); pop.remove(); host.sound.quiet(); host.gauges.replaceChildren(); host.controls.replaceChildren() },
  }
}

export const stars = (score: number) => Math.max(1, Math.round(score * 5))

/** Turns step scores into a verdict: the weakest step decides what nenek complains about. */
export function verdict(results: StepResult[], names: string[], lines: Record<string, [string, string]>): Result {
  const total = results.reduce((sum, r) => sum + r.score, 0) / results.length
  const worst = results.reduce((a, b) => (b.score < a.score ? b : a))
  const n = stars(total)
  const key = n === 5 ? 'perfect' : worst.score < 0.6 && worst.fault ? worst.fault : 'good'
  const [title, nenek] = lines[key]
  return { stars: n, quality: total, title, nenek, parts: results.map((r, i) => [names[i], stars(r.score)]) }
}

/** A guided drag from one point to another across the table, with dots to show the way. */
export class Swipe {
  readonly root = new THREE.Group()
  progress = 0
  done = false
  private wobble = 0
  private held = false
  private dots: THREE.Mesh[] = []
  private ring: THREE.Mesh
  private along: THREE.Vector3
  private length: number

  constructor(private host: DishHost, private from: THREE.Vector3, to: THREE.Vector3, private need = 0.82) {
    this.along = to.clone().sub(from)
    this.length = this.along.length()
    this.along.normalize()
    const ink = new THREE.MeshBasicMaterial({ color: '#2b1a10', depthTest: false, transparent: true })
    const outline = new THREE.MeshBasicMaterial({ color: '#c23524', depthTest: false, transparent: true })
    const geo = new THREE.CircleGeometry(0.035, 12)
    for (let i = 1; i <= 7; i++) {
      const d = new THREE.Mesh(geo, ink)
      d.position.copy(from).addScaledVector(this.along, (i / 7) * this.length)
      this.dots.push(d)
    }
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.16, 28), outline)
    this.ring.position.copy(from)
    for (const m of [...this.dots, this.ring]) { m.rotation.x = -Math.PI / 2; m.renderOrder = 10; this.root.add(m) }
  }

  touch(x: number, y: number, phase: TouchPhase) {
    if (this.done) return
    const p = this.host.kitchen.pointAt(x, y, this.from.y)
    if (!p) return
    const rel = p.sub(this.from), t = rel.dot(this.along) / this.length
    const off = rel.addScaledVector(this.along, -t * this.length).length()
    if (phase === 'down') this.held = t < 0.45 + this.progress && t > -0.6 && off < 0.6
    if (!this.held) return
    if (phase === 'up') { this.held = false; if (this.progress >= this.need) this.end(); return }
    this.progress = Math.min(1, Math.max(0, t))
    this.wobble = Math.max(this.wobble * 0.998, off)
    if (this.progress >= 1) this.end()
  }
  /** Keyboard version: Enter does the whole swipe, neatly but not perfectly. */
  auto() { if (!this.done) { this.wobble = 0.2; this.progress = 1; this.end() } }
  private end() { this.progress = 1; this.done = true; this.held = false; this.root.visible = false; navigator.vibrate?.(12); this.host.sound.play('leaf') }

  /** 1 is a straight swipe, 0 wandered far off the line. */
  get neatness() { return Math.min(1, Math.max(0, 1 - (this.wobble - 0.1) / 0.55)) }

  frame(dt: number, time: number) {
    if (this.done) return
    if (!this.held) this.progress += (0 - this.progress) * Math.min(1, dt * 7)
    this.ring.position.copy(this.from).addScaledVector(this.along, this.progress * this.length)
    this.ring.scale.setScalar(this.held || this.host.kitchen.calm ? 1 : 1 + Math.sin(time * 5) * 0.15)
    this.dots.forEach((d, i) => { d.visible = (i + 1) / 7 > this.progress })
  }
  free() { this.root.removeFromParent(); freeMemory(this.root) }
}

