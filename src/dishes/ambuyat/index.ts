import type { MakeDish } from '../../dish.ts'
import { another } from '../../rules.ts'
import { steppedDish, stars } from '../../steps.ts'
import { t } from '../../text.ts'
import { cacahStep } from './cacah.ts'
import { dipStep } from './dip.ts'
import { gulungStep } from './gulung.ts'
import { potStep } from './pot.ts'
import { judge } from './recipe.ts'
import { newGoo, type Verdict } from './sim.ts'

/** Verdicts nenek also says aloud, each with a recording of the same name in assets/voice. */
const VOICED = ['runny', 'spicy', 'sour', 'soggy', 'lumpy']
let lastLine: string | undefined

export const make: MakeDish = (host) => {
  const s = t().ambuyat
  let goo = newGoo()
  return steppedDish(host, {
    steps: [
      { name: s.steps[0], make: cacahStep },
      { name: s.steps[1], make: (h) => potStep(h, (cooked) => { goo = cooked }) },
      { name: s.steps[2], make: (h) => gulungStep(h, goo) },
      { name: s.steps[3], make: dipStep },
    ],
    verdicts: s.verdicts,
    voiced: VOICED,
    judge(results) {
      const j = judge(results), key = j.key as Verdict
      const [title, ...lines] = s.verdicts[key], nenek = lastLine = another(lines, lastLine)
      return { stars: j.stars, quality: j.total, title, nenek, /* Lumpy has several lines and only the first is recorded. */
        voice: VOICED.includes(key) && (key !== 'lumpy' || nenek === s.verdicts.lumpy[1]) ? key : undefined, parts: results.map((r, i) => [s.steps[i], stars(r.score)]) }
    },
  })
}
