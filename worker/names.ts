/** Refused wherever they appear in a nickname. */
const ANYWHERE = ['fuck', 'shit', 'bitch', 'cunt', 'nigg', 'faggot', 'pussy', 'porn', 'whore', 'slut', 'hitler', 'puki', 'pantat', 'kontol', 'memek', 'butuh', 'lancau', 'bangsat', 'jubur', 'pelir', 'burit', 'haramjadah', 'celaka', 'anjing', 'kimak', 'lahanat']
/** Refused only as whole words, because they also sit inside harmless ones, such as "spesial". */
const WORDS = ['sial', 'babi', 'cock', 'dick', 'rape', 'tits', 'anal', 'ass', 'arse', 'kote', 'fag', 'sex', 'cum', 'nazi', 'palat', 'tetek', 'bida', 'admin', 'nenek']
const LEET: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' }

export const tidy = (name: unknown) => typeof name === 'string' ? name.normalize('NFKC').replace(/\s+/g, ' ').trim() : ''
/** The form used to compare names, so "Nana" and "nana " count as the same. */
export const plain = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

export function nameFault(name: string): 'length' | 'letters' | 'rude' | undefined {
  if ([...name].length < 2 || [...name].length > 14) return 'length'
  if (!/^[\p{L}\p{M}\p{N} ._'-]+$/u.test(name) || !/\p{L}/u.test(name)) return 'letters'
  const read = name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[0134578]/g, (c) => LEET[c])
  const joined = read.replace(/[^\p{L}]/gu, ''), short = joined.replace(/(.)\1+/gu, '$1')
  const squeezed = (w: string) => w.replace(/(.)\1+/g, '$1')
  if (ANYWHERE.some((w) => joined.includes(w) || short.includes(squeezed(w)))) return 'rude'
  if ([...read.split(/[^\p{L}]+/u), joined].some((w) => WORDS.includes(w))) return 'rude'
}
