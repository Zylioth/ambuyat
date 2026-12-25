import { BADGES, wonBadges, type BadgeId, type Kitchen } from './rules.ts'
import { store, t } from './text.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const ICON: Record<BadgeId, string> = {
  first: 'M3 11h18a9 9 0 0 1-18 0zM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4',
  table: 'M12 3.5a3.5 3.5 0 1 0 .01 0zM6.5 13.5a3.5 3.5 0 1 0 .01 0zM17.500 13.500a3.500 3.500 0 1 0 .01 0z',
  stars: 'M12 3l2.700 5.700 6.300.800-4.600 4.300 1.200 6.200-5.600-3.100-5.600 3.100 1.200-6.200L3 9.500l6.300-.800z',
  fast: 'M12 7a7 7 0 1 0 .01 0zM12 14v-3.500M10 3h4M12 3v4',
  points: 'M4 19h16M4.500 15.500L3 7l5 3.500L12 4l4 6.500L21 7l-1.500 8.500z',
  orders: 'M12 20.500C5 15.500 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3.500-2 7-9 12z',
  cat: 'M5 4l4 4h6l4-4v9a7 7 0 0 1-14 0zM9.5 12.5v.1M14.5 12.5v.1M11 16h2',
  scolded: 'M4 4h16v12h-8l-4.500 4.500V16H4zM12 7.500v3.200M12 13.200v.1',
  allScolds: 'M7 10a5 5 0 0 1 10 0c0 4-4 4.500-4 8a2.700 2.700 0 0 1-5.300.5M10 10.500a2 2 0 0 1 4 0c0 1.700-2 1.700-2 3.500',
}
const list = (key: string): string[] => { try { return JSON.parse(store.get(key) ?? '[]') } catch { return [] } }

export const badges = {
  clear() { store.remove('badges'); store.remove('scolds') },
  heard(scold: string) { const all = list('scolds'); if (!all.includes(scold)) store.set('scolds', JSON.stringify([...all, scold])) },
  /** Saves any badge just earned and returns its name. Badges stay once won. */
  check(k: Omit<Kitchen, 'heard'>): string[] {
    const had = list('badges'), fresh = wonBadges({ ...k, heard: list('scolds').length }).filter((id) => !had.includes(id))
    if (fresh.length) store.set('badges', JSON.stringify([...had, ...fresh]))
    return fresh.map((id) => t().badges[id][0])
  },
}

export function setUpBadges() {
  const dialog = $<HTMLDialogElement>('badges')
  $('badgesDone').addEventListener('click', () => dialog.close())
  $('openBadges').addEventListener('click', () => {
    const s = t(), had = list('badges')
    $('badgeCount').textContent = `${BADGES.filter((id) => had.includes(id)).length} / ${BADGES.length}`
    $('badgeList').replaceChildren(...BADGES.map((id) => {
      const won = had.includes(id), secret = id === 'allScolds' && !won, li = document.createElement('li')
      li.classList.toggle('won', won)
      li.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${secret ? 'M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1-1.500 2.300M12 18.500v.1' : ICON[id]}"/></svg><div><b></b><span></span></div><i></i>`
      li.querySelector('b')!.textContent = secret ? s.ui.secret : s.badges[id][0]
      li.querySelector('span')!.textContent = secret ? s.ui.secretNote : s.badges[id][1]
      li.querySelector('i')!.textContent = won ? s.ui.won : s.ui.notWon
      return li
    }))
    dialog.showModal()
    $('badgeList').scrollTop = 0
  })
}
