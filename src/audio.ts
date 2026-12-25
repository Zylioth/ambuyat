import ambienceUrl from './assets/ambience.mp3'
import { bytes } from './look.ts'
import { renderMusic } from './music.ts'
import { store } from './text.ts'
import caramelUrl from './assets/cooking/caramel.mp3'
import fanUrl from './assets/cooking/fan.mp3'
import grillUrl from './assets/cooking/grill.mp3'

/** Nenek speaks Malay whichever language the text is in. */
const VOICE = import.meta.glob<string>('./assets/voice/*.mp3', { eager: true, query: '?url', import: 'default' })

/** The oyen's meows: mew when it arrives, yowl when chased off, chomp when it gets a bite. */
const MEOW = import.meta.glob<string>('./assets/meow/*.mp3', { eager: true, query: '?url', import: 'default' })

async function load(ctx: AudioContext, url: string) {
  return ctx.decodeAudioData(await bytes(url))
}

export type Channel = 'music' | 'river' | 'cooking' | 'voice'
export const CHANNELS: Channel[] = ['music', 'river', 'cooking', 'voice']

/** The river, the fire, the caramel, the fan and nenek's voice are recordings. Everything else is made from filtered noise. */
export class Sound {
  on = true
  /** What the player set in Settings, 0..100. The river starts low because it never stops, and nenek so she does not startle a new player. */
  readonly volume: Record<Channel, number> = { music: 40, river: 40, cooking: 100, voice: 60 }
  private bus?: Record<Channel, GainNode>
  private ctx?: AudioContext
  private pourGain?: GainNode
  private stirGain?: GainNode
  private stirFilter?: BiquadFilterNode
  private sizzleGain?: GainNode
  private boilGain?: GainNode
  private fan?: AudioBuffer
  private noise?: AudioBuffer
  private voice?: AudioBufferSourceNode
  /** Turns the music down while nenek speaks. */
  private musicDip?: GainNode
  private saying = 0

  constructor() {
    for (const c of CHANNELS) {
      const saved = store.get(`dapur.volume.${c}`)
      if (saved !== null && Number(saved) >= 0 && Number(saved) <= 100) this.volume[c] = Number(saved)
    }
  }

  /** Squared, so the slider sounds even from quiet to loud. */
  private gainOf(c: Channel) { return (this.volume[c] / 100) ** 2 }

  setVolume(c: Channel, value: number) {
    this.volume[c] = value
    store.set(`dapur.volume.${c}`, String(value))
    if (this.ctx) this.bus?.[c].gain.setTargetAtTime(this.gainOf(c), this.ctx.currentTime, 0.03)
  }

  /** iPhones mute web pages with the ringer switch unless the page counts as media, like a music app. */
  private asMedia() {
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = this.on ? 'playback' : 'auto'
  }

  /** Browsers only allow audio after a tap, so call this from an input handler. */
  start() {
    this.asMedia()
    if (this.ctx) { if (this.on && this.ctx.state === 'suspended') void this.ctx.resume(); return }
    try {
      const ctx = new AudioContext()
      const channel = (c: Channel) => { const g = new GainNode(ctx, { gain: this.gainOf(c) }); g.connect(ctx.destination); return g }
      const bus = this.bus = { music: channel('music'), river: channel('river'), cooking: channel('cooking'), voice: channel('voice') }
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const layer = (type: BiquadFilterType, hz: number, q: number) => {
        const src = new AudioBufferSourceNode(ctx, { buffer, loop: true })
        const filter = new BiquadFilterNode(ctx, { type, frequency: hz, Q: q })
        const gain = new GainNode(ctx, { gain: 0 })
        src.connect(filter).connect(gain).connect(bus.cooking)
        src.start(0, Math.random())
        return { filter, gain }
      }
      this.pourGain = layer('bandpass', 1300, 0.8).gain
      const stir = layer('bandpass', 500, 3)
      this.stirGain = stir.gain
      this.stirFilter = stir.filter
      this.sizzleGain = this.loop(ctx, grillUrl, bus.cooking)
      this.boilGain = this.loop(ctx, caramelUrl, bus.cooking)
      load(ctx, fanUrl).then((b) => { this.fan = b }, (e) => console.warn('No fan sound', e))
      this.noise = buffer
      this.ctx = ctx
      // Water and evening insects by Kampong Ayer, quietly under everything.
      this.loop(ctx, ambienceUrl, bus.river).gain.linearRampToValueAtTime(3, ctx.currentTime + 3)
      this.musicDip = new GainNode(ctx)
      this.musicDip.connect(bus.music)
      void this.playMusic(ctx, this.musicDip)
      if (!this.on) void ctx.suspend()
    } catch { this.on = false }
  }

  private async playMusic(ctx: AudioContext, out: GainNode) {
    try {
      const rate = 32000, tune = await renderMusic(rate)
      const buffer = ctx.createBuffer(1, tune.length, rate)
      buffer.copyToChannel(tune, 0)
      const src = new AudioBufferSourceNode(ctx, { buffer, loop: true })
      // Fades in, so it never startles anyone.
      const fade = new GainNode(ctx, { gain: 0 })
      fade.gain.setValueAtTime(0, ctx.currentTime)
      fade.gain.linearRampToValueAtTime(1, ctx.currentTime + 4)
      src.connect(fade).connect(out)
      src.start()
    } catch (e) { console.warn('No music', e) }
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

  /** A recording that repeats for good, silent until its gain is raised. */
  private loop(ctx: AudioContext, url: string, out: GainNode) {
    const gain = new GainNode(ctx, { gain: 0 })
    gain.connect(out)
    load(ctx, url).then((buffer) => {
      const src = new AudioBufferSourceNode(ctx, { buffer, loop: true })
      src.connect(gain)
      src.start()
    }, (e) => console.warn('No recording', e))
    return gain
  }

  /** Plays beside nenek's voice, at the cooking sounds' volume. */
  async meow(name: 'mew' | 'yowl' | 'chomp') {
    const url = MEOW[`./assets/meow/${name}.mp3`], ctx = this.ctx
    if (!ctx || !this.on || !url) return
    try {
      const src = new AudioBufferSourceNode(ctx, { buffer: await load(ctx, url) })
      src.connect(this.bus!.cooking)
      src.start()
    } catch (e) { console.warn('No meow', e) }
  }

  /** Plays one of nenek's recorded lines, cutting off any line still going. */
  async say(name: string) {
    this.hush()
    const url = VOICE[`./assets/voice/${name}.mp3`], ctx = this.ctx, mine = this.saying
    if (!ctx || !this.on || !url) return
    try {
      const buffer = await load(ctx, url)
      if (mine !== this.saying) return
      const line = this.voice = new AudioBufferSourceNode(ctx, { buffer })
      line.connect(this.bus!.voice)
      line.onended = () => { if (this.voice === line) this.dip(1, 0.4) }
      this.dip(0.25, 0.08)
      line.start()
    } catch (e) { console.warn('No voice', e) }
  }
  hush() { this.saying++; if (this.voice) { this.voice.stop(); this.dip(1, 0.4) } this.voice = undefined }
  private dip(level: number, seconds: number) { if (this.ctx) this.musicDip?.gain.setTargetAtTime(level, this.ctx.currentTime, seconds) }

  /** Food over a fire, 0..1. */
  sizzle(level: number) {
    if (!this.ctx || !this.sizzleGain) return
    this.sizzleGain.gain.setTargetAtTime(level * 0.6, this.ctx.currentTime, 0.12)
  }

  /** Caramel bubbling in the kuali, 0..1. */
  boil(level: number) {
    if (!this.ctx || !this.boilGain) return
    this.boilGain.gain.setTargetAtTime(level * 0.6, this.ctx.currentTime, 0.12)
  }

  quiet() { this.update(0, 0, 0, 0); this.sizzle(0); this.boil(0) }

  /** Short one-off noises: a leaf rustle, a wave of the fan, a small tap. */
  play(name: 'leaf' | 'fan' | 'tick') {
    if (!this.ctx || !this.noise) return
    if (name === 'fan' && this.fan) {
      const src = new AudioBufferSourceNode(this.ctx, { buffer: this.fan })
      src.connect(this.bus!.cooking); src.start()
      return
    }
    const [from, to, seconds, loud] = { leaf: [2600, 5200, 0.22, 0.22], fan: [350, 900, 0.34, 0.5], tick: [1800, 1200, 0.05, 0.4] }[name]
    const now = this.ctx.currentTime
    const src = new AudioBufferSourceNode(this.ctx, { buffer: this.noise })
    const filter = new BiquadFilterNode(this.ctx, { type: 'bandpass', frequency: from, Q: 0.9 }), gain = new GainNode(this.ctx, { gain: 0 })
    filter.frequency.linearRampToValueAtTime(to, now + seconds)
    gain.gain.linearRampToValueAtTime(loud, now + seconds * 0.3)
    gain.gain.linearRampToValueAtTime(0, now + seconds)
    src.connect(filter).connect(gain).connect(this.bus!.cooking)
    src.start(now, Math.random()); src.stop(now + seconds)
  }

  plop() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const osc = new OscillatorNode(this.ctx, { frequency: 170 })
    const gain = new GainNode(this.ctx, { gain: 0.25 })
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.12)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2)
    osc.connect(gain).connect(this.bus!.cooking)
    osc.start(); osc.stop(now + 0.22)
  }

  toggle() {
    this.on = !this.on
    this.asMedia()
    if (this.on) { this.start(); void this.ctx?.resume() } else void this.ctx?.suspend()
    return this.on
  }
  pause() { void this.ctx?.suspend() }
  resume() { if (this.on) void this.ctx?.resume() }
}
