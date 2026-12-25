import type { Object3D } from 'three'
import type { Kitchen } from './kitchen.ts'
import type { Sound } from './audio.ts'

export type Result = { stars: number; /** How well it was cooked, 0 to 1. */ quality: number; title: string; nenek: string; /** Recording of nenek saying it, if there is one. */ voice?: string; /** The player chased the oyen off. */ shooed?: boolean; parts: [label: string, stars: number][] }
export type TouchPhase = 'down' | 'move' | 'up'
export type Key = 'left' | 'right' | 'up' | 'down' | 'enter'

/** What every dish gives the game. The shell owns the page, the loop and the results card. */
export interface Dish {
  root: Object3D
  /** What a screen reader hears for the 3D view. */
  label(): string
  frame(dt: number, time: number): void
  /** Finger or mouse on the 3D view, in page pixels. */
  touch(x: number, y: number, phase: TouchPhase): void
  /** The key being held, or null once it is let go. */
  key(key: Key | null): void
  hint(): string
  /** Something that has to be shown at once, ahead of the usual pacing of hints. */
  saying?(): string | undefined
  /** Returns the score once, when the dish is finished. */
  result(): Result | null
  reset(): void
  dispose(): void
}

export type DishHost = { kitchen: Kitchen; sound: Sound; gauges: HTMLElement; controls: HTMLElement; /** Cooking has started: the clock runs from the first call. */ begin(): void }
export type MakeDish = (host: DishHost) => Dish
