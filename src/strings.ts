import type { Hint, Verdict } from './sim.ts'

// All in-game wording lives here so a Brunei Malay version can sit beside it.
export const en = {
  hints: {
    start: 'Slide to pour, then stir in circles.',
    stir: 'Keep stirring, or it goes lumpy.',
    pour: 'Not hot enough yet. Pour more.',
    cold: 'Too cool to thicken. Add more hot water.',
    enough: "That's enough water. Stop pouring.",
    fast: 'Slow down, you are splashing it out!',
    keep: 'Keep stirring until it turns clear.',
    ready: 'Clear and stretchy. Lift the spoon!',
  } satisfies Record<Hint, string>,
  verdicts: {
    raw: ['Still raw', 'Nenek: "This is starch water, sayang. Hotter, and faster."'],
    runny: ['Too runny', 'Nenek: "Are we eating it or drinking it?"'],
    stiff: ['Too stiff', 'Nenek: "I could patch the roof with this. More water."'],
    lumpy: ['Lumpy', 'Nenek: "I found a lump. And its whole family."'],
    messy: ['Half on the table', 'Nenek: "Good ambuyat. Shame the table is eating it."'],
    good: ['Good bowl', 'Nenek: "Not bad. Next time, I sit and you cook."'],
    perfect: ['Just right', 'Nenek: "Clear, smooth, stretchy. Who taught you? Me, of course."'],
  } satisfies Record<Verdict, [string, string]>,
  pourLevels: ['Off', 'Trickle', 'Steady', 'Fast'],
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  noWebgl: 'This browser could not start 3D graphics. Try updating it, or open the game in Chrome or Safari.',
}
