// The oyen that raids the table. Tap it away before it gets a bite.
import sneak from './assets/oyen/sneak.webp'
import caught from './assets/oyen/caught.webp'
import { store, t } from './text.ts'

/** How often a dish gets a visitor, how far into its step, how long it takes to reach the food, and the taps to shoo it. */
const CHANCE = 0.5, TAPS = 3, CREEP = 5, FLEE = 0.7
export const CAT_AFTER = 2.5

/** Which step the cat turns up in, or -1. Never on a player's first dish. */
export function planRaid(steps: number) {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('cat')) return 0
  const cooked = ['ambuyat', 'wajid', 'panggang', 'penyaram'].some((id) => store.get(`${id}.best`))
  return cooked && Math.random() < CHANCE ? Math.floor(Math.random() * steps) : -1
}

export class Cat {
  private el = document.createElement('button')
  private img = document.createElement('img')
  private taps = 0
  private time = 0
  private fled = 0
  private flinch = 0
  private end: 'shooed' | 'stole' | null = null
  private told = false

  constructor() {
    this.el.type = 'button'
    this.el.className = 'oyen'
    this.el.setAttribute('aria-label', t().ui.shoo)
    this.img.src = sneak
    this.img.alt = ''
    this.el.append(this.img)
    this.el.addEventListener('click', () => {
      if (this.end) return
      navigator.vibrate?.(12)
      this.flinch = 0.25
      this.img.src = caught
      if (++this.taps >= TAPS) this.end = 'shooed'
    })
    document.body.append(this.el)
    this.place()
  }

  /** Still on its way to the food. */
  get hunting() { return !this.end }
  /** It runs off with nothing, because the step is over. */
  flee() { if (!this.end) { this.end = 'shooed'; this.told = true } }

  /** Returns what just happened, once. */
  frame(dt: number): 'shooed' | 'stole' | undefined {
    if (this.end) this.fled += dt
    else {
      if (this.flinch > 0 && (this.flinch -= dt) <= 0) this.img.src = sneak
      else if (this.flinch <= 0) this.time += dt
      if (this.time >= CREEP) this.end = 'stole'
    }
    this.place()
    if (this.fled >= FLEE) this.el.remove()
    if (this.end && !this.told) { this.told = true; return this.end }
  }

  private place() {
    // In from the left edge towards the middle, then back out the way it came.
    const near = Math.min(1, this.time / CREEP) * (1 - Math.min(1, this.fled / FLEE))
    const hop = Math.abs(Math.sin((this.time + this.fled) * (this.end ? 18 : 7))) * 7
    const shake = this.flinch > 0 ? Math.sin(this.flinch * 80) * 5 : 0
    this.el.style.transform = `translate(calc(${near} * (min(50vw, 240px) - 20px) - 100% + ${20 + shake}px), ${-hop}px)`
  }

  remove() { this.el.remove() }
}
