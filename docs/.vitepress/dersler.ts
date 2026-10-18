import liste from './dersler.json'

export interface Ders {
  slug: string
  ad: string
  kisa: string
  uniteler: string[]
}

export const DERSLER: Ders[] = liste

/** Vize ilk 7 üniteyi, final 14 ünitenin tamamını kapsar. */
export const VIZE_SON_UNITE = 7

export const iki = (n: number) => String(n).padStart(2, '0')

/** "ikna-03" biçiminde ünite kimliği */
export const uniteId = (slug: string, unite: number) => `${slug}-${iki(unite)}`

export function dersBul(slug: string): Ders | undefined {
  return DERSLER.find((d) => d.slug === slug)
}

/** "ikna-03" → { ders, unite } */
export function uniteCoz(id: string) {
  const [slug, no] = id.split('-')
  return { ders: dersBul(slug), slug, unite: Number(no) }
}
