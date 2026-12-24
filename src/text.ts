import type { Hint, Verdict } from './dishes/ambuyat/sim.ts'

export type Lang = 'en' | 'ms'
export type DishId = 'ambuyat' | 'wajid' | 'panggang'

type Text = {
  home: { title: string; best: string; notYet: string; soon: string }
  dishes: Record<DishId, string>
  ui: Record<'menu' | 'restart' | 'install' | 'sound' | 'language' | 'on' | 'off' | 'again' | 'best' | 'update' | 'ios' | 'loading' | 'noWebgl' | 'noDish' | 'stars', string>
  ambuyat: {
    heat: string; water: string; pour: string; lift: string; texture: string; smooth: string; stage: string
    pourLevels: [string, string, string, string]
    hints: Record<Hint, string>
    verdicts: Record<Verdict, [title: string, nenek: string]>
  }
}

const en: Text = {
  home: { title: 'What are we cooking today?', best: 'Best', notYet: 'Not cooked yet', soon: 'Coming soon' },
  dishes: { ambuyat: 'Ambuyat', wajid: 'Wajid Temburong', panggang: 'Pulut panggang' },
  ui: {
    menu: 'Menu', restart: 'Start over', install: 'Install', sound: 'Sound', language: 'Language', on: 'on', off: 'off',
    again: 'Make another', best: 'Your best', update: 'New version. Refresh',
    ios: 'To install on iPhone: tap Share, then Add to Home Screen.',
    loading: 'Loading',
    noWebgl: 'This browser could not start 3D. Try the latest Chrome or Safari.',
    noDish: 'Could not load this dish. Check your internet and try again.',
    stars: '{n} out of 5 stars',
  },
  ambuyat: {
    heat: 'Heat', water: 'Water', pour: 'Pour hot water', lift: 'Lift the spoon', texture: 'Texture', smooth: 'Smoothness',
    stage: 'Bowl of ambulung. Drag in circles to stir, or hold the left or right arrow key.',
    pourLevels: ['Off', 'Trickle', 'Steady', 'Fast'],
    hints: {
      start: 'Slide to pour, then stir in circles.',
      stir: 'Keep stirring, or it goes lumpy.',
      pour: 'Not hot enough yet. Pour more.',
      cold: 'It has cooled down. Add hot water.',
      enough: "That's enough water. Stop pouring.",
      fast: 'Slow down, you are splashing it!',
      keep: 'Keep stirring until it turns clear.',
      ready: 'Clear and stretchy. Lift the spoon!',
    },
    verdicts: {
      raw: ['Still raw', 'This is starch water. Hotter, and faster.'],
      runny: ['Too runny', 'Are we eating it or drinking it?'],
      stiff: ['Too stiff', 'I could patch the roof with this. More water.'],
      lumpy: ['Lumpy', 'I found a lump. And its whole family.'],
      messy: ['Half on the table', 'Good ambuyat. Shame the table is eating it.'],
      good: ['Good bowl', 'Not bad. Next time, I sit and you cook.'],
      perfect: ['Just right', 'Clear, smooth, stretchy. Who taught you? Me, of course.'],
    },
  },
}

// Brunei Malay: standard Malay as used in Brunei, kept short. Common English app words stay in English.
const ms: Text = {
  home: { title: 'Hari ini masak apa?', best: 'Terbaik', notYet: 'Belum dimasak', soon: 'Akan datang' },
  dishes: { ambuyat: 'Ambuyat', wajid: 'Wajid Temburong', panggang: 'Pulut panggang' },
  ui: {
    menu: 'Menu', restart: 'Mula semula', install: 'Install', sound: 'Bunyi', language: 'Bahasa', on: 'on', off: 'off',
    again: 'Masak lagi', best: 'Terbaik', update: 'Ada versi baru. Refresh',
    ios: 'Untuk install di iPhone: tekan Share, kemudian Add to Home Screen.',
    loading: 'Loading',
    noWebgl: 'Browser ini tidak dapat membuka 3D. Gunakan Chrome atau Safari yang terbaru.',
    noDish: 'Tiada internet. Cuba lagi sebentar.',
    stars: '{n} daripada 5 bintang',
  },
  ambuyat: {
    heat: 'Panas', water: 'Air', pour: 'Tuang air panas', lift: 'Angkat sudu', texture: 'Pekat', smooth: 'Licin',
    stage: 'Mangkuk ambulung. Pusingkan jari untuk mengacau, atau tekan anak panah kiri atau kanan.',
    pourLevels: ['Tutup', 'Sikit', 'Sederhana', 'Laju'],
    hints: {
      start: 'Tuang air panas, kemudian kacau.',
      stir: 'Kacau terus, nanti berketul.',
      pour: 'Belum cukup panas. Tuang lagi.',
      cold: 'Sudah sejuk. Tambah air panas.',
      enough: 'Air sudah cukup. Berhenti tuang.',
      fast: 'Perlahan sikit, nanti tumpah!',
      keep: 'Kacau lagi sampai jernih.',
      ready: 'Sudah jernih dan pekat. Angkat sudu!',
    },
    verdicts: {
      raw: ['Belum masak', 'Ini masih air ambulung. Air mesti panas.'],
      runny: ['Terlalu cair', 'Ini untuk dimakan atau diminum?'],
      stiff: ['Terlalu keras', 'Boleh tampal atap dengan ini. Tambah air.'],
      lumpy: ['Berketul', 'Jumpa satu ketul. Keluarganya pun ada.'],
      messy: ['Banyak yang tumpah', 'Sedap, tapi meja yang makan dulu.'],
      good: ['Boleh tahan', 'Boleh tahan. Lain kali, nenek duduk saja.'],
      perfect: ['Memang menjadi!', 'Jernih, licin, pekat. Siapa yang ajar? Nenek juga.'],
    },
  },
}

const all = { en, ms }
export const store = {
  get(key: string) { try { return localStorage.getItem(key) } catch { return null } },
  set(key: string, value: string) { try { localStorage.setItem(key, value) } catch { /* private mode: play on without saving */ } },
}

const saved = store.get('dapur.lang')
export let lang: Lang = saved === 'en' || saved === 'ms' ? saved : navigator.language.startsWith('ms') ? 'ms' : 'en'
export const t = () => all[lang]
export function setLang(next: Lang) { lang = next; store.set('dapur.lang', next) }
