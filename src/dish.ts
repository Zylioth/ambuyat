import type { Object3D } from 'three'
import type { Kitchen } from './kitchen.ts'
import type { Sound } from './audio.ts'

export type Result = { stars: number; title: string; nenek: string; parts: [label: string, stars: number][] }

/** What every dish gives the game. The shell owns the page, the loop and the results card. */
export interface Dish {
  root: Object3D
  frame(dt: number, time: number): void
  /** Finger or mouse on the 3D view, in page pixels. */
  touch(x: number, y: number, down: boolean): void
  /** Arrow keys: -1, 0 or 1. */
  key(direction: number): void
  hint(): string
  /** Returns the score once, when the dish is finished. */
  result(): Result | null
  reset(): void
  /** Rewrites this dish's wording after a language change. */
  relabel(): void
  dispose(): void
}

export type DishHost = { kitchen: Kitchen; sound: Sound; gauges: HTMLElement; controls: HTMLElement; begin(): void }
export type MakeDish = (host: DishHost) => Dish
