/**
 * "Dang Mengalai", a traditional Brunei song, with our own 8-bit backing. It is played from these notes, so there is no file to download and it loops with no gap.
 * Notes are name:steps, 16 steps to a bar. A dash is a rest.
 */
const VERSE = [
  'A5:4 G5:2 A5:3 C6:1 B5:2 A5:1 B5:1 G5:4 G5:2 F5:2 E5:2 D5:2 E5:2 G5:4',
  'A5:4 G5:2 A5:3 C6:1 B5:2 A5:1 B5:1 A5:1 G5:6 -:11',
  'F5:4 G5:2 A5:3 C6:1 B5:2 A5:1 B5:1 A5:1 G5:3 G5:2 F5:2 E5:2 D5:2 C5:2 D5:2 E5:11',
  'G5:1 F5:2 E5:1 F5:1 E5:1 D5:13 -:4',
].join(' ').split(' ').map((item) => { const [name, steps] = item.split(':'); return { name, steps: Number(steps) } })
const HARMONY = ['Am', 'C', 'Am', 'G', 'F', 'C', 'Am', 'Dm']
const VERSES = 4
const VERSE_STEPS = VERSE.reduce((n, v) => n + v.steps, 0)

const STEP = 60 / 135.5 / 4
/** Bass note, then the chord the gulintangan part runs over. */
const CHORDS: Record<string, number[]> = { C: [36, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69], Em: [40, 59, 64, 67], Dm: [38, 62, 65, 69] }
const RUN = [0, 2, 1, 2, 0, 2, 1, 2]
const BASS = [[0, 5, 0], [6, 2, 7], [8, 4, 0], [12, 2, 7], [14, 2, 0]]
const DUM = [0, 8, 10], TAK = [3, 6, 12, 14]
const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const midi = (name: string) => NAMES[name[0]] + 12 * (Number(name[1]) + 1)
/** Two white keys down, for the second voice. */
const below = (name: string) => { const i = 'CDEFGAB'.indexOf(name[0]) - 2; return midi('CDEFGAB'[(i + 7) % 7] + (Number(name[1]) - (i < 0 ? 1 : 0))) }
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** Takes the harsh edge off a square wave's jumps. */
const soften = (t: number, dt: number) => t < dt ? -((1 - t / dt) ** 2) : t > 1 - dt ? (1 - (1 - t) / dt) ** 2 : 0

/** Takes a break every few milliseconds, so making the tune never freezes the game. */
export async function renderMusic(rate: number) {
  const out = new Float32Array(Math.round(VERSES * VERSE_STEPS * STEP * rate))
  let rested = performance.now()
  /** Sounds that run past the end carry on at the start, which hides the loop. */
  const add = async (step: number, seconds: number, loud: number, fade: number, wave: (t: number) => number) => {
    const from = Math.round(step * STEP * rate), n = Math.floor(seconds * rate)
    for (let i = 0; i < n; i++) {
      const t = i / rate, edge = Math.min(1, t / 0.003, (seconds - t) / 0.012)
      out[(from + i) % out.length] += wave(t) * loud * edge * Math.exp(-t * fade)
    }
    if (performance.now() - rested > 6) { await new Promise((done) => setTimeout(done)); rested = performance.now() }
  }
  const pulse = (note: number, duty: number, vibrato = 0) => {
    let phase = 0
    return (t: number) => {
      const dt = hz(note) * (1 + (t > 0.18 ? vibrato * Math.sin(t * 36) : 0)) / rate
      phase = (phase + dt) % 1
      return (phase < duty ? 1 : -1) + soften(phase, dt) - soften((phase + 1 - duty) % 1, dt) - (2 * duty - 1)
    }
  }
  const triangle = (note: number) => (t: number) => 4 * Math.abs((t * hz(note)) % 1 - 0.5) - 1
  const drum = (t: number) => Math.sin(2 * Math.PI * (75 * t + 3.2 * (1 - Math.exp(-t * 28))))
  let seed = 1
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1 }

  for (let verse = 0; verse < VERSES; verse++) {
    // The second voice joins for the last two verses.
    const rich = verse >= 2, start = verse * VERSE_STEPS
    let step = start
    for (const { name, steps } of VERSE) {
      if (name !== '-') {
        const seconds = steps * STEP * 0.94
        await add(step, seconds, 0.2, 1.6, pulse(midi(name), rich ? 0.5 : 0.25, 0.006))
        if (rich) await add(step, seconds, 0.07, 2, pulse(below(name), 0.25))
      }
      step += steps
    }
    for (const [bar, chord] of HARMONY.entries()) {
      const [root, ...tones] = CHORDS[chord], from = start + bar * 16
      for (const [i, tone] of RUN.entries()) await add(from + i * 2, STEP * 1.8, 0.06, 9, pulse(tones[tone], 0.125))
      for (const [at, steps, up] of BASS) await add(from + at, steps * STEP * 0.9, 0.28, 1.5, triangle(root + up))
      for (const at of DUM) await add(from + at, 0.2, 0.3, 14, drum)
      for (const at of TAK) await add(from + at, 0.07, at === 12 ? 0.14 : 0.07, 45, noise)
    }
  }
  return out
}
