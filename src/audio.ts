/** Pouring and stirring sounds made from filtered noise, so there is nothing to download. */
export class Sound {
  on = true
  private ctx?: AudioContext
  private pourGain?: GainNode
  private stirGain?: GainNode
  private stirFilter?: BiquadFilterNode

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
      this.ctx = ctx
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
