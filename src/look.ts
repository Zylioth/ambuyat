import * as THREE from 'three'
import bowlUrl from './assets/ambuyat/bowl.webp'
import matUrl from './assets/ambuyat/mat.webp'
import propsUrl from './assets/ambuyat/props.webp'
import shapesUrl from './assets/ambuyat/shapes.bin?url'

type Shape = 'cacah' | 'chilli' | 'candas' | 'pool' | 'twirl'
/** Shapes and painted pictures made in Blender by blender/bake_for_game.py. */
export type Look = { bowl: THREE.Texture; mat: THREE.Texture; props: THREE.Texture; shapes: Record<Shape, THREE.BufferGeometry> }

let loading: Promise<Look> | undefined
let ready: Look | undefined

/** The look, if it has arrived. */
export const lookNow = () => ready

export function loadLook() {
  return loading ??= Promise.all([picture(bowlUrl), picture(matUrl), picture(propsUrl), bytes(shapesUrl)])
    .then(([bowl, mat, props, file]) => ready = { bowl, mat, props, shapes: readShapes(file) })
    // Forget a failed download, so opening the dish again tries again.
    .catch((e) => { loading = undefined; throw e })
}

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
function readShapes(file: ArrayBuffer) {
  const start = 4 + new DataView(file).getUint32(0, true)
  const parts = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, start - 4))) as Record<Shape, Part>
  return Object.fromEntries(Object.entries(parts).map(([name, p]) => {
    const g = new THREE.BufferGeometry()
    let at = start + p.at
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(file, at, p.verts * 3), (v) => (v / 32767) * p.size), 3))
    at += p.verts * 6
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int16Array(file, at, p.verts * 3), (v) => v / 32767), 3))
    at += p.verts * 6
    if (p.uv) { g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(file, at, p.verts * 2), 2, true)); at += p.verts * 4 }
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(file, at, p.corners), 1))
    return [name, g]
  })) as Record<Shape, THREE.BufferGeometry>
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
