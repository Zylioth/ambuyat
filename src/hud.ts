/** Small building blocks for the panel under and above the food. */
export function gauge(text: string, good: readonly [number, number]) {
  const el = document.createElement('div')
  el.className = 'gauge'
  el.innerHTML = '<span></span><div class="track"><i class="good"></i><b></b></div>'
  const label = el.querySelector('span')!, zone = el.querySelector<HTMLElement>('.good')!, needle = el.querySelector<HTMLElement>('b')!
  label.textContent = text
  zone.style.left = `${good[0] * 100}%`
  zone.style.width = `${(good[1] - good[0]) * 100}%`
  let shown = -1
  /** value runs 0..1 across the track. */
  return { el, set(value: number) { const p = Math.round(Math.min(1, Math.max(0, value)) * 200) / 2; if (p === shown) return; needle.style.left = `${shown = p}%`; el.classList.toggle('in', value >= good[0] && value <= good[1]) } }
}

export function button(text: string, onClick: () => void, main = true) {
  const el = document.createElement('button')
  el.type = 'button'
  if (main) el.className = 'main'
  el.textContent = text
  el.addEventListener('click', onClick)
  return { el, enable(on: boolean) { if (el.disabled === on) el.disabled = !on } }
}

export function slider(text: string, words: string[], onInput: () => void, start = 0) {
  const el = document.createElement('div')
  el.className = 'slider'
  el.innerHTML = `<label for="level"><span></span><output for="level"></output></label><input id="level" type="range" min="0" max="100" step="5" value="${start}">`
  const input = el.querySelector('input')!, out = el.querySelector('output')!
  el.querySelector('span')!.textContent = text
  const show = () => {
    const v = Number(input.value), word = words[v === 0 ? 0 : v < 35 ? 1 : v < 80 ? 2 : 3]
    input.style.setProperty('--v', `${v}%`)
    input.setAttribute('aria-valuetext', word)
    out.textContent = word
  }
  input.addEventListener('input', () => { show(); onInput() })
  show()
  return {
    el, input,
    get value() { return Number(input.value) / 100 },
    set(v: number) { input.value = String(v * 100); show() },
  }
}

export function row(...els: HTMLElement[]) {
  const el = document.createElement('div')
  el.className = 'row'
  el.append(...els)
  return el
}
