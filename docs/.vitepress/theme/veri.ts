import { uniteCoz, iki } from '../dersler'

export interface Soru {
  id: string
  soru: string
  secenekler: string[]
  cevap: number
  aciklama: string
  onemli?: string[]
  /** Ünite sorusunun kaynağı: kitabın ünite sonu sorusundan uyarlanan ya da yapay zekânın kitaptan ürettiği (varsayılan) */
  tur?: 'unite-sonu' | 'yz'
  /** tur 'unite-sonu' ise kitaptaki ünite sonu soru numarası */
  uniteSonu?: number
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
/** Testlerde kullanılan, hangi dersten/üniteden geldiği bilinen soru (unite 0 = üniteye bağlanamayan çıkmış soru) */
export interface KonumluSoru extends Soru {
  ders: string
  unite: number
  /** Çıkmış sorudan uyarlandıysa hangi sınav(lar)da çıktığı, ör. "2024-2025 Vize" */
  kaynak?: string[]
  /** false: konu güncel e-kitapta yok (eski müfredat) */
  guncel?: boolean
}
/** docs/<ders>/data/cikmis.json içindeki soru */
export interface CikmisSoru extends Soru {
  sinav: 'vize' | 'final'
  unite?: number
  kaynak: string[]
  guncel?: boolean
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

// docs/<ders>/data/cikmis.json: çıkmış sınav sorularından uyarlanan deneme havuzu
const cikmisModuller = import.meta.glob<{ default: { sorular: CikmisSoru[] } }>('../../*/data/cikmis.json')
const cikmisYol = (slug: string) => `../../${slug}/data/cikmis.json`

export function cikmisVarMi(slug: string) {
  return cikmisYol(slug) in cikmisModuller
}

async function cikmisTumu(slug: string): Promise<KonumluSoru[]> {
  const yukleyici = cikmisModuller[cikmisYol(slug)]
  if (!yukleyici) return []
  const { sorular } = (await yukleyici()).default
  return sorular.map(({ sinav, ...s }) => ({ ...s, ders: slug, unite: s.unite ?? 0 }))
}

/**
 * Vize kapsamı: ünitesi bilinen soruda ünite 1–7; ünitesi bilinmeyende vize sınavında çıkmış olması.
 * Final kapsamı: hepsi.
 */
export async function cikmisYukle(slug: string, tur: 'vize' | 'final', eskiDahil = true): Promise<KonumluSoru[]> {
  const yukleyici = cikmisModuller[cikmisYol(slug)]
  if (!yukleyici) return []
  const { sorular } = (await yukleyici()).default
  return sorular
    .filter((s) => eskiDahil || s.guncel !== false)
    .filter((s) => tur === 'final' || (s.unite ? s.unite <= 7 : s.sinav === 'vize'))
    .map(({ sinav, ...s }) => ({ ...s, ders: slug, unite: s.unite ?? 0 }))
}

/** Sorunun tasnifi: çıkmış sınav sorusu, kitabın ünite sonu sorusu ya da yapay zekânın kitaptan ürettiği soru. */
export type SoruKaynagi = 'cikmis' | 'unite-sonu' | 'yz'

export const KAYNAK_ADI: Record<SoruKaynagi, string> = {
  cikmis: 'Çıkmış soru',
  'unite-sonu': 'Ünite sonu sorusu',
  yz: 'Yapay zekâ sorusu',
}

/**
 * Çıkmış havuzundaki "Ek soru"lar bir sınavda çıkmamıştır; çıkmış soru bulunmayan konular için
 * yapay zekâ tarafından kitaptan hazırlanmıştır, bu yüzden 'yz' sayılır.
 */
export function soruKaynagi(s: Pick<KonumluSoru, 'id' | 'kaynak' | 'tur'>): SoruKaynagi {
  if (s.id.includes('-cikmis-')) return (s.kaynak ?? []).some((k) => k !== 'Ek soru') ? 'cikmis' : 'yz'
  return s.tur === 'unite-sonu' ? 'unite-sonu' : 'yz'
}

/** Kitabında ünite sonu sorusu bulunan dersler (İmaj ve TV e-kitaplarında çoktan seçmeli ünite sonu sorusu yok). */
const UNITE_SONU_OLAN = new Set(['ikna', 'kurumsal', 'saglik', 'yazim'])
export function uniteSonuVarMi(slug: string) {
  return UNITE_SONU_OLAN.has(slug)
}

/** Deneme için üç kaynağın havuzları (kapsam: vize/final; eski müfredat çıkmışları isteğe bağlı). */
export async function havuzlariYukle(
  slug: string,
  tur: 'vize' | 'final',
  uniteler: number[],
  eskiDahil = true,
): Promise<Record<SoruKaynagi, KonumluSoru[]>> {
  const [cikmis, unite] = await Promise.all([cikmisYukle(slug, tur, eskiDahil), sorulariYukle(slug, uniteler)])
  const h: Record<SoruKaynagi, KonumluSoru[]> = { cikmis: [], 'unite-sonu': [], yz: [] }
  for (const s of [...cikmis, ...unite]) h[soruKaynagi(s)].push(s)
  return h
}

/** Soru id'lerinden ("ikna-03-07", "ikna-cikmis-012") soruları bulur; silinmiş sorular atlanır. */
export async function idIleSorular(idler: string[]): Promise<KonumluSoru[]> {
  const gruplar = [...new Set(idler.map((id) => id.split('-').slice(0, 2).join('-')))]
  const havuz = new Map<string, KonumluSoru>()
  await Promise.all(
    gruplar.map(async (grup) => {
      const [slug, ek] = grup.split('-')
      if (ek === 'cikmis') {
        ;(await cikmisTumu(slug)).forEach((s) => havuz.set(s.id, s))
        return
      }
      const { unite } = uniteCoz(grup)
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

/** Kökün sonundaki olumsuz yüklem: "… hangisi değildir?", "… hangisi yer almaz?" */
const OLUMSUZ_SON =
  /(\s)((?:yer )?(?:değil(?:dir)?|yanlış(?:tır|lardandır)|yoktur|\p{L}+m[ae]z|\p{L}+m[ae]m[ae](?:kta|kte|lı|li)d[ıi]r))(\s*\?\s*)$/u

/** Soru kökü: veride kalın kelime yoksa olumsuz yüklem vurgulanır (sınav kâğıdında da altı çizilidir). */
export function soruBicimle(metin: string): string {
  return bicimle(metin.includes('**') ? metin : metin.replace(OLUMSUZ_SON, '$1**$2**$3'))
}
