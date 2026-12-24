import ambienceUrl from './assets/ambience.mp3'

/** Nenek speaks Malay whichever language the text is in. */
const VOICE = import.meta.glob<string>('./assets/voice/*.mp3', { eager: true, query: '?url', import: 'default' })

async function load(ctx: AudioContext, url: string) {
  return ctx.decodeAudioData(url.startsWith('data:')
    ? Uint8Array.from(atob(url.split(',')[1]), (c) => c.charCodeAt(0)).buffer
    : await (await fetch(url)).arrayBuffer())
}

/** The river and nenek's voice are recordings. Everything else is made from filtered noise. */
export class Sound {
  on = true
  private ctx?: AudioContext
  private pourGain?: GainNode
  private stirGain?: GainNode
  private stirFilter?: BiquadFilterNode
  private sizzleGain?: GainNode
  private noise?: AudioBuffer
  private voice?: AudioBufferSourceNode
  private saying = 0

  /** Browsers only allow audio after a tap, so call this from an input handler. */
  start() {
    if (this.ctx) { if (this.on && this.ctx.state === 'suspended') void this.ctx.resume(); return }
    try {
      const ctx = new AudioContext()
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const layer = (type: BiquadFilterType, hz: number, q: number) => {
        const src = new AudioBufferSourceNode(ctx, { buffer, loop: true })
        const filter = new BiquadFilterNode(ctx, { type, frequency: hz, Q: q })
        const gain = new GainNode(ctx, { gain: 0 })
        src.connect(filter).connect(gain).connect(ctx.destination)
        src.start(0, Math.random())
        return { filter, gain }
      }
      this.pourGain = layer('bandpass', 1300, 0.8).gain
      const stir = layer('bandpass', 500, 3)
      this.stirGain = stir.gain
      this.stirFilter = stir.filter
      this.sizzleGain = layer('highpass', 4200, 0.4).gain
      this.noise = buffer
      this.ctx = ctx
      void this.river(ctx)
      if (!this.on) void ctx.suspend()
    } catch { this.on = false }
  }

  update(pour: number, speed: number, thick: number, time: number) {
    if (!this.ctx || !this.pourGain || !this.stirGain || !this.stirFilter) return
    const now = this.ctx.currentTime
    this.pourGain.gain.setTargetAtTime(pour * 0.07, now, 0.08)
    // Thick goo squelches: lower pitch, pulsing with each part-turn.
    const squelch = 1 - thick * 0.7 * (0.5 + 0.5 * Math.sin(time * 13))
    this.stirGain.gain.setTargetAtTime(Math.min(1, speed) * 0.16 * squelch, now, 0.05)
    this.stirFilter.frequency.setTargetAtTime(620 - thick * 420 + speed * 60, now, 0.08)
  }

  /** Water and evening insects by Kampong Ayer, looped quietly under everything. */
  private async river(ctx: AudioContext) {
    try {
      const src = new AudioBufferSourceNode(ctx, { buffer: await load(ctx, ambienceUrl), loop: true })
      const gain = new GainNode(ctx, { gain: 0 })
      gain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 3)
      src.connect(gain).connect(ctx.destination)
      src.start()
    } catch (e) { console.warn('No river sound', e) }
  }

  /** Plays one of nenek's recorded lines, cutting off any line still going. */
  async say(name: string) {
    this.hush()
    const url = VOICE[`./assets/voice/${name}.mp3`], ctx = this.ctx, mine = this.saying
    if (!ctx || !this.on || !url) return
    try {
      const buffer = await load(ctx, url)
      if (mine !== this.saying) return
      this.voice = new AudioBufferSourceNode(ctx, { buffer })
      this.voice.connect(ctx.destination)
      this.voice.start()
    } catch (e) { console.warn('No voice', e) }
  }
  hush() { this.saying++; this.voice?.stop(); this.voice = undefined }

  /** Food over a fire, 0..1, with small random crackles. */
  sizzle(level: number) {
    if (!this.ctx || !this.sizzleGain) return
    this.sizzleGain.gain.setTargetAtTime(level * 0.05 * (Math.random() < 0.06 ? 3 : 1), this.ctx.currentTime, 0.04)
  }

  quiet() { this.update(0, 0, 0, 0); this.sizzle(0) }

  /** Short one-off noises: a leaf rustle, a wave of the fan, a small tap. */
  play(name: 'leaf' | 'fan' | 'tick') {
    if (!this.ctx || !this.noise) return
    const [from, to, seconds, loud] = { leaf: [2600, 5200, 0.22, 0.22], fan: [350, 900, 0.34, 0.5], tick: [1800, 1200, 0.05, 0.4] }[name]
    const now = this.ctx.currentTime
    const src = new AudioBufferSourceNode(this.ctx, { buffer: this.noise })
    const filter = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: from, Q: 0.9 }), gain = new GainNode(this.ctx, { gain: 0 })
    filter.frequency.linearRampToValueAtTime(to, now + seconds)
    gain.gain.linearRampToValueAtTime(loud, now + seconds * 0.3)
    gain.gain.linearRampToValueAtTime(0, now + seconds)
    src.connect(filter).connect(gain).connect(this.ctx.destination)
    src.start(now, Math.random()); src.stop(now + seconds)
  }

  plop() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const osc = new OscillatorNode(this.ctx, { frequency: 170 })
    const gain = new GainNode(this.ctx, { gain: 0.25 })
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.12)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
    osc.connect(gain).connect(this.ctx.destination)
    osc.start(); osc.stop(now + 0.22)
  }

  toggle() {
    this.on = !this.on
    if (this.on) { this.start(); void this.ctx?.resume() } else void this.ctx?.suspend()
    return this.on
  }
  pause() { void this.ctx?.suspend() }
  resume() { if (this.on) void this.ctx?.resume() }
}
