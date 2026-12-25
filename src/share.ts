import ambuyat from './assets/share/ambuyat.webp'
import panggang from './assets/share/panggang.webp'
import penyaram from './assets/share/penyaram.webp'
import wajid from './assets/share/wajid.webp'
import river from './assets/kampong-ayer.webp'
import nenekUrl from './assets/nenek.webp'
import { NAME, SITE } from './config.ts'
import { t, type DishId } from './text.ts'

export type Shared = { dish: DishId; stars: number; score: number; time: string; quote: string }
const FOOD: Record<DishId, string> = { ambuyat, wajid, panggang, penyaram }
const W = 1080, H = 1350, SEAM = 810, BAND = 1140
const TEAL = '#0d4a50', DEEP = '#08343a', CREAM = '#fff3dc', INK = '#2b1a10', CHILLI = '#c23524', EMBER = '#8a2013'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
async function picture(url: string) { const i = new Image(); i.src = url; await i.decode(); return i }

/** A poster of the dish that dares friends to beat the score. A bad dish gets nenek's scolding instead of the food. */
async function poster(r: Shared) {
  const s = t(), proud = r.stars >= 4
  const face = (size: number, weight = 800) => `${weight} ${size}px 'Baloo 2 Variable', ui-rounded, sans-serif`
  const [back, nenek] = await Promise.all([picture(proud ? FOOD[r.dish] : river), picture(nenekUrl), document.fonts.load(face(60)).catch(() => [])])
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const c = canvas.getContext('2d')!
  const box = (x: number, y: number, w: number, h: number, radius: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, radius); c.fill() }
  /** Writes one line, shrinking it until it fits. Returns its width. */
  const write = (text: string, x: number, y: number, size: number, wide: number, fill: string, align: CanvasTextAlign = 'left') => {
    c.font = face(size)
    while (c.measureText(text).width > wide && size > 20) c.font = face(size -= 2)
    c.textAlign = align; c.fillStyle = fill; c.fillText(text, x, y)
    return c.measureText(text).width
  }
  /** Splits a line of speech so it fits a bubble. */
  const wrap = (text: string, size: number, wide: number) => {
    c.font = face(size, 700)
    const lines = ['']
    for (const word of text.split(' ')) { const next = `${lines.at(-1)} ${word}`.trim(); if (c.measureText(next).width > wide && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next }
    return lines
  }
  const bubble = (x: number, middle: number, wide: number, big: number, most: number, tail: number) => {
    let size = big, lines = wrap(r.quote, size, wide - 72)
    while (lines.length > most && size > 26) lines = wrap(r.quote, size -= 2, wide - 72)
    const step = size * 1.16, h = lines.length * step + 48, top = middle - h / 2
    c.fillStyle = TEAL; c.beginPath(); c.moveTo(x + 6, tail - 26); c.lineTo(x - 34, tail + 8); c.lineTo(x + 6, tail + 26); c.fill()
    box(x, top, wide, h, 34, TEAL)
    c.textAlign = 'center'; c.fillStyle = CREAM
    lines.forEach((line, i) => c.fillText(line, x + wide / 2, top + 24 + step * (i + 0.78)))
  }

  c.fillStyle = CREAM; c.fillRect(0, 0, W, H)
  const zoom = Math.max(W / back.width, SEAM / back.height), bw = back.width * zoom, bh = back.height * zoom
  c.save(); c.beginPath(); c.rect(0, 0, W, SEAM); c.clip()
  c.drawImage(back, (W - bw) / 2, (SEAM - bh) / 2, bw, bh); c.restore()

  // The house sign from the start screen.
  c.font = face(58)
  const sign = c.measureText(NAME).width + 76
  c.fillStyle = DEEP; c.fillRect(92, 0, 8, 50); c.fillRect(40 + sign - 60, 0, 8, 50)
  box(40, 52, sign, 104, 26, DEEP); box(40, 44, sign, 104, 26, TEAL)
  c.strokeStyle = CREAM; c.lineWidth = 4; c.beginPath(); c.roundRect(49, 53, sign - 18, 86, 19); c.stroke()
  write(NAME, 40 + sign / 2, 119, 58, sign, CREAM, 'center')

  const tall = proud ? 460 : 640, wide = (nenek.width / nenek.height) * tall
  c.fillStyle = CREAM; c.fillRect(0, SEAM, W, H - SEAM)
  if (proud) {
    c.drawImage(nenek, 12, BAND - tall, wide, tall)
    bubble(424, SEAM - 8, 616, 40, 2, SEAM - 4)
  } else {
    c.drawImage(nenek, 0, SEAM - tall, wide, tall)
    bubble(520, 400, 530, 58, 5, 420)
  }

  const left = proud ? 424 : 60, room = W - 40 - left
  write(s.dishes[r.dish], left, proud ? 944 : 896, 50, room - 260, INK)
  c.font = face(50); c.textAlign = 'right'
  for (let i = 0; i < 5; i++) { c.fillStyle = i < r.stars ? CHILLI : '#dcc391'; c.fillText('★', W - 40 - (4 - i) * 48, proud ? 942 : 894) }
  const used = write(String(r.score), left - 6, 1108, 212, room, TEAL)
  write('/ 1,000', left + used + 10, 1064, 44, 220, INK)
  write(r.time, left + used + 10, 1108, 36, 220, '#6b5540')

  c.fillStyle = EMBER; c.fillRect(0, BAND, W, 10); c.fillStyle = CHILLI; c.fillRect(0, BAND + 10, W, H - BAND - 10)
  write(proud ? s.ui.dare : s.ui.dareBad, W / 2, 1250, 92, W - 90, '#fff', 'center')
  write(new URL(SITE).host, W / 2, 1312, 40, W - 90, '#ffe9c9', 'center')
  return new Promise<Blob>((ok, no) => canvas.toBlob((b) => b ? ok(b) : no(new Error('No picture')), 'image/jpeg', 0.9))
}

export function setUpShare() {
  const dialog = $<HTMLDialogElement>('share'), img = $('poster') as HTMLImageElement, send = $<HTMLButtonElement>('sendPoster'), save = $<HTMLAnchorElement>('savePoster')
  let file: File | undefined, words = '', asked = 0
  const forget = () => { asked++; if (img.src) URL.revokeObjectURL(img.src); img.removeAttribute('src'); file = undefined }
  send.addEventListener('click', async () => {
    if (!file) return
    try { await navigator.share({ files: [file], text: words }) } catch (e) {
      // Closing the phone's share sheet also lands here, and needs no message.
      if ((e as Error).name !== 'AbortError') { $('shareNote').textContent = t().ui.noShare; $('shareNote').hidden = false }
    }
  })
  $('shareDone').addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', forget)
  /** Shows the poster first, so the player sees what they are about to send. */
  return async (r: Shared) => {
    forget()
    const mine = asked, s = t(), note = $('shareNote')
    send.hidden = save.hidden = img.hidden = true
    note.textContent = s.ui.loading; note.hidden = false
    dialog.showModal()
    try {
      const blob = await poster(r)
      if (mine !== asked) return
      file = new File([blob], `dapur-nenek-${r.dish}-${r.score}.jpg`, { type: 'image/jpeg' })
      words = s.ui.shareText.replace('{dish}', s.dishes[r.dish]).replace('{n}', String(r.score)) + ` ${SITE}?from=share#${r.dish}`
      img.src = save.href = URL.createObjectURL(blob); img.alt = words; save.download = file.name
      note.hidden = true; img.hidden = save.hidden = false
      send.hidden = !navigator.canShare?.({ files: [file] })
    } catch (e) { console.error(e); if (mine === asked) note.textContent = s.ui.noShare }
  }
}
