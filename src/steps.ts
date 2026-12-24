import * as THREE from 'three'
import type { Dish, DishHost, Key, Result, TouchPhase } from './dish.ts'
import { freeMemory } from './kitchen.ts'
import { button } from './hud.ts'


/** One stage of a recipe. It builds its own 3D scene and controls, and ends by calling finish. */
export interface Step {
  root: THREE.Object3D
  label: string
  frame(dt: number, time: number): void
  touch(x: number, y: number, phase: TouchPhase): void
  key(key: Key | null): void
  hint(): string
}
export type StepHost = DishHost & { /** Ends the step with a score from 0 to 1. */ finish(score: number, fault?: string): void }
export type StepResult = { score: number; fault?: string }

const PAUSE = 0.7

/** Runs an opening choice, then each step in order, then scores the lot. */
export function steppedDish<C extends string>(host: DishHost, plan: {
  question: string
  choices: { id: C; label: string }[]
  /** Shown behind the opening choice. */
  cover: () => THREE.Object3D
  steps: { name: string; make: (host: StepHost, choice: C) => Step }[]
  judge: (results: StepResult[]) => Result
}): Dish {
  const root = new THREE.Group()
  let step: Step | null = null, index = -1, choice = plan.choices[0].id
  let results: StepResult[] = [], leaving = 0, done: Result | null = null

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
    step = null; index = -1; results = []; leaving = 0; done = null
    swap(plan.cover())
    host.gauges.replaceChildren(); host.controls.replaceChildren(...plan.choices.map((c) =>
      button(c.label, () => { choice = c.id; host.begin(); go(0) }).el))
  }
  function go(next: number) {
    index = next
    const mine = next
    host.gauges.replaceChildren(); host.controls.replaceChildren()
    step = plan.steps[next].make({
      ...host,
      finish(score, fault) {
        if (index !== mine || leaving) return
        results.push({ score: Math.min(1, Math.max(0, score)), fault })
        leaving = PAUSE
        for (const b of host.controls.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button,input')) b.disabled = true
        host.sound.play('leaf')
      },
    }, choice)
    showProgress()
    host.gauges.prepend(progress)
    swap(step.root)
  }
  choose()

  return {
    root,
    label: () => step?.label ?? plan.question,
    hint: () => step?.hint() ?? plan.question,
    touch(x, y, phase) { if (phase === 'down' && step) host.begin(); if (!leaving) step?.touch(x, y, phase) },
    key(key) { if (key && step) host.begin(); if (!leaving || !key) step?.key(key) },
    frame(dt, time) {
      step?.frame(dt, time)
      if (leaving && (leaving -= dt) <= 0) {
        leaving = 0
        if (index + 1 < plan.steps.length) go(index + 1)
        else if (!done) { done = plan.judge(results); index = plan.steps.length; showProgress() }
      }
    },
    result() { const r = done; if (r) { done = null; leaving = 0 } return r },
    reset: choose,
    dispose() { host.sound.quiet(); host.gauges.replaceChildren(); host.controls.replaceChildren() },
  }
}

export const stars = (score: number) => Math.max(1, Math.round(score * 5))

/** Turns step scores into a verdict: the weakest step decides what nenek complains about. */
export function verdict(results: StepResult[], names: string[], lines: Record<string, [string, string]>): Result {
  const total = results.reduce((sum, r) => sum + r.score, 0) / results.length
  const worst = results.reduce((a, b) => (b.score < a.score ? b : a))
  const n = stars(total)
  const key = worst.score < 0.6 && worst.fault ? worst.fault : n === 5 ? 'perfect' : 'good'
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

