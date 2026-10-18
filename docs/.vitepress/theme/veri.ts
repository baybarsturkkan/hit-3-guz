import { uniteCoz, iki } from '../dersler'

export interface Soru {
  id: string
  soru: string
  secenekler: string[]
  cevap: number
  aciklama: string
  onemli?: string[]
}
export interface Kart {
  on: string
  arka: string
}
export interface UniteVeri {
  unite: number
  kartlar: Kart[]
  sorular: Soru[]
}
/** Testlerde kullanılan, hangi dersten/üniteden geldiği bilinen soru */
export interface KonumluSoru extends Soru {
  ders: string
  unite: number
}

// docs/<ders>/data/uNN.json dosyaları; lazy: sadece ihtiyaç duyulan ünite indirilir.
const moduller = import.meta.glob<{ default: UniteVeri }>('../../*/data/u*.json')

const yol = (slug: string, unite: number) => `../../${slug}/data/u${iki(unite)}.json`

export function uniteVarMi(slug: string, unite: number) {
  return yol(slug, unite) in moduller
}

export async function uniteYukle(slug: string, unite: number): Promise<UniteVeri | null> {
  const yukleyici = moduller[yol(slug, unite)]
  if (!yukleyici) return null
  return (await yukleyici()).default
}

export async function uniteYukleId(id: string) {
  const { slug, unite } = uniteCoz(id)
  return uniteYukle(slug, unite)
}

/** Bir dersin verilen ünitelerindeki tüm sorular (yazılmamış üniteler atlanır) */
export async function sorulariYukle(slug: string, uniteler: number[]): Promise<KonumluSoru[]> {
  const veriler = await Promise.all(uniteler.map((u) => uniteYukle(slug, u)))
  return veriler.flatMap((v, i) =>
    v ? v.sorular.map((s) => ({ ...s, ders: slug, unite: uniteler[i] })) : [],
  )
}

/** Soru id'lerinden ("ikna-03-07") soruları bulur; silinmiş sorular atlanır. */
export async function idIleSorular(idler: string[]): Promise<KonumluSoru[]> {
  const uniteler = [...new Set(idler.map((id) => id.split('-').slice(0, 2).join('-')))]
  const havuz = new Map<string, KonumluSoru>()
  await Promise.all(
    uniteler.map(async (uid) => {
      const { slug, unite } = uniteCoz(uid)
      const v = await uniteYukle(slug, unite)
      v?.sorular.forEach((s) => havuz.set(s.id, { ...s, ders: slug, unite }))
    }),
  )
  return idler.map((id) => havuz.get(id)).filter((s): s is KonumluSoru => !!s)
}

export function karistir<T>(dizi: T[]): T[] {
  const a = [...dizi]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Üniteler arasında dengeli örnekleme: her üniteden sırayla birer soru çekilir. */
export function dengeliSec(sorular: KonumluSoru[], adet: number): KonumluSoru[] {
  const gruplar = new Map<number, KonumluSoru[]>()
  for (const s of karistir(sorular)) {
    if (!gruplar.has(s.unite)) gruplar.set(s.unite, [])
    gruplar.get(s.unite)!.push(s)
  }
  const kuyruklar = karistir([...gruplar.values()])
  const secilen: KonumluSoru[] = []
  while (secilen.length < adet && kuyruklar.some((k) => k.length)) {
    for (const k of kuyruklar) {
      const s = k.shift()
      if (s && secilen.length < adet) secilen.push(s)
    }
  }
  return karistir(secilen)
}

export const HARFLER = ['A', 'B', 'C', 'D', 'E']

/** Soru/kart metinleri için güvenli mini biçim: HTML kaçırılır, yalnızca **kalın** ve satır sonu desteklenir. */
export function bicimle(metin: string): string {
  return metin
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
}
