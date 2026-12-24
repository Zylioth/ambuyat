import * as THREE from 'three'
import type { Framing } from './kitchen.ts'
import { makeAmbuyatServing, makePanggangPlate, makeWajidPlate } from './models.ts'
import type { DishId } from './text.ts'

export const HOME: Framing = { lookAt: new THREE.Vector3(0, 0, 0.55), fitWidth: 1.75, minDistance: 7.4, pitch: 44 }

/** The start screen looks a little higher, so nenek fits behind the table. */
export const START: Framing = { lookAt: new THREE.Vector3(0, 0.35, -0.75), fitWidth: 1.75, minDistance: 7.4, pitch: 38 }

/** Nenek's table with all three dishes laid out. */
export function makeHome() {
  const root = new THREE.Group()
  const place = (id: DishId, o: THREE.Object3D, x: number, z: number) => { o.position.set(x, 0.04, z); o.userData.dish = id; root.add(o); return o }
  const dishes = [
    place('ambuyat', makeAmbuyatServing(), 0, -0.95),
    place('wajid', makeWajidPlate(), -0.93, 0.62),
    place('panggang', makePanggangPlate(), 0.93, 0.62),
  ]
  return { root, dishes }
}
