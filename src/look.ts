import * as THREE from 'three'
import bowlUrl from './assets/ambuyat/bowl.webp'
import matUrl from './assets/ambuyat/mat.webp'
import propsUrl from './assets/ambuyat/props.webp'
import shapesUrl from './assets/ambuyat/shapes.bin?url'
import rollUrl from './assets/panggang/roll.webp'
import charUrl from './assets/panggang/char.webp'
import openUrl from './assets/panggang/open.webp'
import leafUrl from './assets/panggang/leaf.webp'
import riceUrl from './assets/panggang/rice.webp'
import fillingUrl from './assets/panggang/filling.webp'
import panggangUrl from './assets/panggang/shapes.bin?url'
import penyaramUrl from './assets/penyaram/penyaram.webp'
import penyaramShapesUrl from './assets/penyaram/shapes.bin?url'
import parcelAUrl from './assets/wajid/parcelA.webp'
import parcelBUrl from './assets/wajid/parcelB.webp'
import openedUrl from './assets/wajid/open.webp'
import wajidRiceUrl from './assets/wajid/rice.webp'
import grainUrl from './assets/wajid/grain.webp'
import insideUrl from './assets/wajid/inside.webp'
import outsideUrl from './assets/wajid/outside.webp'
import wajidUrl from './assets/wajid/shapes.bin?url'

type Shapes<Name extends string> = Record<Name, THREE.BufferGeometry>
/** Shapes and painted pictures made in Blender by the scripts in blender/. */
export type AmbuyatLook = { bowl: THREE.Texture; mat: THREE.Texture; props: THREE.Texture; shapes: Shapes<'cacahBowl' | 'sauce' | 'rings' | 'shallot' | 'lime' | 'chilli' | 'candas' | 'pool' | 'twirl'> }
export type PanggangLook = Record<'roll' | 'char' | 'open' | 'leaf' | 'rice' | 'filling', THREE.Texture> & { shapes: Shapes<'under' | 'over' | 'leaf' | 'rice' | 'plugA' | 'plugB' | 'crumbs'> }
export type PenyaramLook = { skin: THREE.Texture; shapes: Shapes<'penyaram'> }
export type WajidLook = Record<'parcelA' | 'parcelB' | 'open' | 'rice' | 'grain' | 'inside' | 'outside', THREE.Texture> & { shapes: Shapes<'parcelA' | 'parcelB' | 'open' | 'wajid'> }

/** Downloads one dish's look once, and keeps it. */
function look<T>(fetchAll: () => Promise<T>) {
  let loading: Promise<T> | undefined, ready: T | undefined
  return {
    /** The look, if it has arrived. */
    now: () => ready,
    load: () => loading ??= fetchAll().then((got) => ready = got)
      // Forget a failed download, so opening the dish again tries again.
      .catch((e) => { loading = undefined; throw e }),
  }
}

export const ambuyatLook = look<AmbuyatLook>(async () => {
  const [bowl, mat, props, file] = await Promise.all([picture(bowlUrl), picture(matUrl), picture(propsUrl), bytes(shapesUrl)])
  return { bowl, mat, props, shapes: readShapes(file) }
})
export const panggangLook = look<PanggangLook>(async () => {
  const [roll, char, open, leaf, rice, filling, file] = await Promise.all([picture(rollUrl), picture(charUrl), picture(openUrl), picture(leafUrl), picture(riceUrl), picture(fillingUrl), bytes(panggangUrl)])
  // This one is a map of where the grill burns first, not a colour.
  char.colorSpace = THREE.NoColorSpace
  return { roll, char, open, leaf, rice, filling, shapes: readShapes(file) }
})
export const penyaramLook = look<PenyaramLook>(async () => {
  const [skin, file] = await Promise.all([picture(penyaramUrl), bytes(penyaramShapesUrl)])
  return { skin, shapes: readShapes(file) }
})
export const wajidLook = look<WajidLook>(async () => {
  const [parcelA, parcelB, open, rice, grain, inside, outside, file] = await Promise.all([picture(parcelAUrl), picture(parcelBUrl), picture(openedUrl), picture(wajidRiceUrl), picture(grainUrl), picture(insideUrl), picture(outsideUrl), bytes(wajidUrl)])
  // This one holds the bumps of the grains, not a colour.
  grain.colorSpace = THREE.NoColorSpace
  return { parcelA, parcelB, open, rice, grain, inside, outside, shapes: readShapes(file) }
})

async function picture(url: string) {
  const t = await new THREE.TextureLoader().loadAsync(url)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export async function bytes(url: string): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) return Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0)).buffer
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.arrayBuffer()
}

type Part = { verts: number; corners: number; size: number; at: number; uv: boolean }

/** A length, a JSON list of parts, then each part's positions, normals, picture positions and corners as whole numbers. */
function readShapes<Name extends string>(file: ArrayBuffer) {
  const start = 4 + new DataView(file).getUint32(0, true)
  const parts = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, start - 4))) as Record<Name, Part>
  return Object.fromEntries(Object.entries<Part>(parts).map(([name, p]) => {
    const g = new THREE.BufferGeometry()
    let at = start + p.at
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(file, at, p.verts * 3), (v) => (v / 32767) * p.size), 3))
    at += p.verts * 6
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int16Array(file, at, p.verts * 3), (v) => v / 32767), 3))
    at += p.verts * 6
    if (p.uv) { g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(file, at, p.verts * 2), 2, true)); at += p.verts * 4 }
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(file, at, p.corners), 1))
    return [name, g]
  })) as Shapes<Name>
}

/** Cooked ambuyat: glossy, and brighter at the edges, as if light were passing through it. */
export function gelMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#e0cb98', roughness: 0.1, transparent: true, opacity: 0.84, envMapIntensity: 1.1 })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.);
      outgoingLight += vec3(.26, .2, .09) * rim;
      diffuseColor.a = min(1., diffuseColor.a + rim * .3);
      #include <opaque_fragment>`)
  }
  return m
}

/** Grilled banana leaf. The brown spreads from where the leaf touches the grill, and past 0.92 it turns black. */
export function grilledMaterial(look: PanggangLook) {
  const char = { value: 0 }
  const m = new THREE.MeshStandardMaterial({ map: look.roll, roughness: 0.5, side: THREE.DoubleSide })
  m.color.setRGB(1.9, 1.9, 1.7)
  // Listed on the material so its memory is freed with it.
  Object.assign(m, { charMap: look.char })
  m.onBeforeCompile = (s) => {
    s.uniforms.uChar = char; s.uniforms.uCharMap = { value: look.char }
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uChar; uniform sampler2D uCharMap;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float heat = texture2D(uCharMap, vMapUv).r * 1.5 + (uChar - .75) * 1.3;
        float burn = smoothstep(.72, .98, heat) * smoothstep(0., .2, uChar);
        vec3 brown = mix(vec3(.24, .1, .025), vec3(.085, .03, .012), smoothstep(.85, 1.25, heat));
        brown = mix(brown, vec3(.012, .009, .008), smoothstep(.9, 1.12, uChar));
        diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.), vec3(1.05, .85, .6), min(1., uChar)), brown, burn);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .85, burn);')
  }
  return { material: m, char }
}
