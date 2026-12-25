import * as THREE from 'three'
import type { Framing } from './kitchen.ts'
import { ambuyatLook, panggangLook, penyaramLook, wajidLook } from './look.ts'
import { makeAmbuyatServing, makePaintedPanggang, makePaintedServing, makePaintedWajidPlate, makePanggangPlate, makePenyaramPlate, makeWajidPlate } from './models.ts'
import type { DishId } from './text.ts'

/** Looks a little high, so nenek fits behind the table. */
export const HOME: Framing = { lookAt: new THREE.Vector3(0, 0.35, -0.75), fitWidth: 1.75, minDistance: 7.4, pitch: 38 }

/** Nenek's table with every dish laid out. */
export function makeHome() {
  const root = new THREE.Group(), ambuyat = ambuyatLook.now(), panggang = panggangLook.now(), wajid = wajidLook.now()
  const place = (id: DishId, o: THREE.Object3D, x: number, z: number) => { o.position.set(x, 0.04, z); o.userData.dish = id; o.userData.tag = new THREE.Vector3(x, 0, z + 0.72); root.add(o); return o }
  const dishes = [
    place('ambuyat', ambuyat ? makePaintedServing(ambuyat) : makeAmbuyatServing(), -0.93, -0.8),
    place('penyaram', makePenyaramPlate(penyaramLook.now()), 0.93, -0.8),
    place('wajid', wajid ? makePaintedWajidPlate(wajid) : makeWajidPlate(), -0.93, 0.98),
    place('panggang', panggang ? makePaintedPanggang(panggang) : makePanggangPlate(), 0.93, 0.98),
  ]
  return { root, dishes }
}
