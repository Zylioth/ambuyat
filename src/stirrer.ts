import * as THREE from 'three'

/** A spoon that chases the finger round a bowl. Positions are in bowl units, where 1 is the rim. */
export class Stirrer {
  pos = new THREE.Vector2(0.35, 0.3)
  vel = new THREE.Vector2()
  /** Stirring in comfortable turns per second, smoothed. */
  speed = 0
  private target = new THREE.Vector2(0.35, 0.3)

  aim(hit: THREE.Vector3 | null, radius: number) { if (hit) this.target.set(hit.x / radius, hit.z / radius).clampLength(0, 0.76) }

  /** Keyboard stirring: walk the spoon round the bowl. */
  turn(radians: number, reach = 0.55) {
    const a = this.target.angle() + radians
    this.target.set(Math.cos(a), Math.sin(a)).multiplyScalar(reach)
  }

  move(dt: number, thick: number) {
    // Thick food drags on the spoon, so it trails the finger more.
    const k = 420 - thick * 330, c = 2 * Math.sqrt(k) * (0.85 + thick * 0.35), h = dt / 4
    let v = 0
    for (let i = 0; i < 4; i++) {
      this.vel.x += ((this.target.x - this.pos.x) * k - this.vel.x * c) * h
      this.vel.y += ((this.target.y - this.pos.y) * k - this.vel.y * c) * h
      this.pos.addScaledVector(this.vel, h)
      if (this.pos.length() > 0.8) this.pos.setLength(0.8)
      v += this.vel.length() / 4
    }
    // 3.2 bowl-units a second is about one comfortable turn.
    this.speed += (v / 3.2 - this.speed) * Math.min(1, dt * 7)
  }
  rest(dt: number) { this.vel.multiplyScalar(Math.exp(-dt * 24)); this.speed *= Math.exp(-dt * 7) }

  pose(spoon: THREE.Object3D, radius: number, y: number) {
    spoon.position.set(this.pos.x * radius, y, this.pos.y * radius)
    spoon.rotation.set(-0.12 + this.vel.y * 0.03, Math.atan2(this.vel.x, this.vel.y) * 0.15, -0.42 - this.vel.x * 0.03)
  }
}
