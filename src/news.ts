// The welcome for a first visit, what changed in an update, and how to put the game on the home screen.
import { lang, setLang, store } from './text.ts'

/** Every release, newest first. Add one at the top for each release, and copy its lines into the Notion patch notes. */
const NOTES: { version: string; en: string[]; ms: string[] }[] = [
  { version: '1.2.1', en: ['Watch out for the oyen! Tap it away before it gets a bite.', 'New badge: Cat chaser.', 'All patch notes are now on the menu.', 'Tidier menus. Language is now in Settings.', 'Fixed: chilli pieces fell through the cacah bowl.'], ms: ['Jaga-jaga, ada oyen! Ketuk ia sebelum ia makan.', 'Badge baru: Halau oyen.', 'Semua patch notes ada di menu.', 'Menu lebih kemas. Bahasa ada di Settings.', 'Dibetulkan: cili tembus mangkuk cacah.'] },
  { version: '1.2', en: ['Penyaram is on the table.', 'Ambuyat: make your own cacah, then twirl and dip.', 'Nenek has new things to say.', 'Redo a step that goes wrong.'], ms: ['Penyaram sudah ada di meja.', 'Ambuyat: buat cacah sendiri, gulung dan cacah.', 'Nenek ada ayat baru.', 'Buli cuba lagi kalau salah.'] },
  { version: '1.0', en: ["Win new plates from nenek's orders, and choose one."], ms: ['Dapatkan pinggan baru dari order nenek, dan pilih satu.'] },
  { version: '0.7', en: ['8-bit "Dang Mengalai" music.'], ms: ['Lagu "Dang Mengalai" 8-bit.'] },
  { version: '0.6', en: ['Online leaderboard and 8 badges.', 'Share your score as a picture.'], ms: ['Leaderboard online dan 8 badge.', 'Share skor awda sebagai gambar.'] },
  { version: '0.5', en: ["Score up to 1,000 points, with a timer and nenek's orders."], ms: ['Skor sampai 1,000 mata, ada timer dan order nenek.'] },
  { version: '0.4', en: ['Better-looking food and new menus.'], ms: ['Makanan lebih cantik dan menu baru.'] },
  { version: '0.3', en: ['Nenek has a voice.', 'Real cooking sounds.'], ms: ['Nenek sudah bersuara.', 'Bunyi masak yang sebenar.'] },
  { version: '0.2', en: ['Wajid Temburong and pulut panggang.', 'English and Malay.'], ms: ['Wajid Temburong dan pulut panggang.', 'Bahasa Inggeris dan Melayu.'] },
  { version: '0.1', en: ['The first ambuyat.'], ms: ['Ambuyat pertama.'] },
]
/** The newest release, shown once to players who had an older one. */
export const VERSION = NOTES[0].version

const WORDS = {
  en: {
    ok: 'OK', notes: 'Patch notes', next: 'Next', skip: 'Skip', later: 'Later', done: 'Start',
    newTitle: "What's new in {v}",
    updateTitle: 'New version', update: 'A new version of the game is ready.', refresh: 'Refresh',
    welcome: 'Welcome!', hello: "Cook Bruneian dishes in nenek's kitchen.", pick: 'Choose your language.',
    how: 'How to play', steps: ['Pick a dish from the table.', 'Follow what nenek says at the top.', 'Keep the marker in the green zone.', 'Get 5 stars if you can.'],
    home: 'Add to home screen', why: 'It plays full screen and opens like an app.',
    share: 'Tap Share {i}. If you cannot see it, tap ··· first.', add: 'Choose Add to Home Screen {i}.', open: 'Open the game from the new icon.',
    menu: 'Tap the {i} menu in your browser.', addAndroid: 'Choose Add to Home screen or Install app.', install: 'Install now',
    separate: 'The home screen app keeps its own save. Stars you have here will not move over.',
    inApp: 'You are inside another app. Open this page in Safari or Chrome first.', copy: 'Copy link', copied: 'Link copied',
  },
  ms: {
    ok: 'OK', notes: 'Patch notes', next: 'Seterusnya', skip: 'Skip', later: 'Nanti', done: 'Mula',
    newTitle: 'Apa yang baru di {v}',
    updateTitle: 'Versi baru', update: 'Versi baru game ani sudah siap.', refresh: 'Refresh',
    welcome: 'Selamat datang!', hello: 'Masak makanan Brunei di dapur nenek.', pick: 'Pilih bahasa.',
    how: 'Cara bermain', steps: ['Pilih makanan di meja.', 'Ikut apa nenek cakap di atas.', 'Jaga penanda di kawasan hijau.', 'Cuba dapatkan 5 bintang.'],
    home: 'Add to Home Screen', why: 'Game jadi full screen dan buka macam app.',
    share: 'Tekan Share {i}. Kalau inda nampak, tekan ··· dulu.', add: 'Pilih Add to Home Screen {i}.', open: 'Buka game dari icon baru atu.',
    menu: 'Tekan menu {i} di browser.', addAndroid: 'Pilih Add to Home screen atau Install app.', install: 'Install sekarang',
    separate: 'App di home screen ada simpanan sendiri. Bintang di sini inda ikut pindah.',
    inApp: 'Awda di dalam app lain. Buka page ani di Safari atau Chrome dulu.', copy: 'Copy link', copied: 'Link sudah di-copy',
  },
}
const words = () => WORDS[lang]

const ua = navigator.userAgent
// iPads report themselves as Macs, but Macs have no touch screen.
export const ios = /iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1)
const android = /Android/.test(ua)
export const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
/** The browsers built into Threads, WhatsApp, Discord and the like cannot add to the home screen. */
const inApp = /FBAN|FBAV|Instagram|Barcelona|Line\/|Discord|WhatsApp|; wv\)/.test(ua) || (ios && !/Safari\//.test(ua) && !installed())
/** Only phones and tablets have a home screen worth adding to. */
export const canAdd = () => (ios || android) && !installed() && !import.meta.env.VITE_EMBED

type InstallEvent = Event & { prompt(): Promise<void> }
let installer: InstallEvent | undefined
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e as InstallEvent })

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', ...inside: (Node | string)[]) => {
  const el = document.createElement(tag)
  el.textContent = text
  el.append(...inside)
  return el
}
const list = (lines: string[]) => make('ul', '', ...lines.map((s) => make('li', s)))
const SHARE = 'M12 15V4M7.5 8L12 3.5L16.5 8M5 13v7h14v-7'
const ADD = 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM12 8v8M8 12h8'
const DOTS = 'M12 5h.01M12 12h.01M12 19h.01'
/** A line of instructions with its button drawn where {i} stands. */
function line(text: string, path: string) {
  const [before, after = ''] = text.split('{i}')
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), shape = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true')
  shape.setAttribute('d', path); svg.append(shape)
  return make('li', '', before, svg, after)
}

function homeSteps(warn: boolean): Node[] {
  const w = words()
  if (inApp) {
    const copy = make('button', w.copy)
    copy.type = 'button'
    copy.addEventListener('click', () => void navigator.clipboard?.writeText(location.origin).then(() => { copy.textContent = w.copied }, () => { copy.textContent = location.origin }))
    return [make('p', w.inApp), copy]
  }
  const out: Node[] = [make('p', w.why)]
  if (ios) out.push(make('ol', '', line(w.share, SHARE), line(w.add, ADD), make('li', w.open)))
  else if (installer) {
    const go = make('button', w.install)
    go.type = 'button'
    go.addEventListener('click', () => { void installer?.prompt(); installer = undefined; go.disabled = true })
    out.push(go)
  } else out.push(make('ol', '', line(w.menu, DOTS), make('li', w.addAndroid), make('li', w.open)))
  if (warn && ios) out.push(make('small', w.separate))
  return out
}

type Page = { title: string; body: () => Node[]; ok: string; later?: string; run?: () => void }
/** Shows the pages one after another. "Later" leaves at once; the last OK finishes. */
function show(pages: Page[], finished: () => void = () => {}) {
  const box = $<HTMLDialogElement>('note'), ok = $<HTMLButtonElement>('noteOk'), later = $<HTMLButtonElement>('noteLater')
  let at = 0
  const draw = () => {
    const page = pages[at]
    $('noteTitle').textContent = page.title
    $('noteBody').replaceChildren(...page.body())
    ok.textContent = page.ok
    later.hidden = !page.later
    later.textContent = page.later ?? ''
  }
  ok.onclick = () => {
    pages[at].run?.()
    if (++at < pages.length) draw()
    else end()
  }
  // Noted at once: the browser only reports a closed dialog on its next frame. Back and Escape come through onclose.
  const end = () => { box.close(); finished() }
  later.onclick = end
  box.onclose = finished
  draw()
  if (!box.open) box.showModal()
}

export function showHomeSteps(warn: boolean) {
  show([{ title: words().home, body: () => homeSteps(warn), ok: words().ok }])
}

/** The whole history, from the loudspeaker on the menu. */
export function showNotes() {
  show([{ title: words().notes, ok: words().ok, body: () => NOTES.flatMap((n) => [make('h3', n.version), list(n[lang])]) }])
  $('noteBody').scrollTop = 0
}

function welcome(relabel: () => void) {
  const pages = () => {
    const w = words()
    const list: Page[] = [
      {
        // Sound needs a tap first, so nenek greets as the player leaves this card.
        title: w.welcome, ok: w.next, later: w.skip, run: greet,
        body: () => {
          const picks = (['en', 'ms'] as const).map((id) => {
            const b = make('button', id === 'en' ? 'English' : 'Bahasa Melayu')
            b.type = 'button'
            b.setAttribute('aria-pressed', String(id === lang))
            // Start again from the first card, now in the chosen language.
            b.addEventListener('click', () => { setLang(id); relabel(); show(pages(), seen) })
            return b
          })
          return [make('p', words().hello), make('p', words().pick), ...picks]
        },
      },
      { title: w.how, ok: canAdd() ? w.next : w.done, later: w.skip, body: () => [make('ul', '', ...words().steps.map((s) => make('li', s)))] },
    ]
    if (canAdd()) list.push({ title: w.home, ok: w.done, body: () => homeSteps(false) })
    return list
  }
  show(pages(), seen)
}

const seen = () => store.set('news', VERSION)
let waiting: (() => void) | undefined, putOff = false

/** A new version has downloaded. It is offered on the menu, never in the middle of cooking. */
export function updateReady(refresh: () => void) {
  waiting = refresh
  popUp()
}

let player = false, redraw = () => {}, greet = () => {}
export function setUpNews(hasPlayed: boolean, relabel: () => void, hello: () => void) {
  greet = hello
  player = hasPlayed
  redraw = relabel
}

/** Shows whatever is due. Call it whenever a menu comes up. */
export function popUp() {
  // A dialog sits above everything, so wait for the loading screen to go.
  if (!$('loading').hidden) return
  const view = document.body.dataset.view
  if ((view !== 'start' && view !== 'home') || document.querySelector('dialog[open]')) return
  const w = words()
  if (waiting && !putOff) {
    const refresh = waiting
    show([{ title: w.updateTitle, body: () => [make('p', w.update)], ok: w.refresh, later: w.later, run: refresh }], () => { putOff = true })
    return
  }
  if (store.get('news') === VERSION) return
  if (!player) return welcome(redraw)
  show([{
    title: w.newTitle.replace('{v}', VERSION), ok: w.ok,
    body: () => [list(NOTES[0][lang]), ...(canAdd() && ios ? [make('small', w.separate)] : [])],
  }], seen)
}
