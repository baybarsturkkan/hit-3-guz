import { reactive } from 'vue'

/**
 * Öğrencinin ilerlemesi yalnızca kendi tarayıcısında (localStorage) tutulur.
 * Depolama kapalıysa (gizli pencere vb.) site yine çalışır, sadece kalıcılık olmaz.
 */

const ONEK = 'hit3:'
/** Tekrar listesindeki bir soru art arda bu kadar doğru cevaplanınca listeden çıkar. */
export const TEKRAR_CIKIS_SERISI = 2

export interface TekrarKaydi {
  seri: number
  yanlis: number
  eklendi: number
}
export interface UniteSkoru {
  dogru: number
  toplam: number
  enIyi: number
  tarih: number
}
export interface DenemeKaydi {
  ders: string
  tur: 'vize' | 'final' | 'tekrar'
  dogru: number
  toplam: number
  sureSn?: number
  tarih: number
}

interface Durum {
  hazir: boolean
  calistim: Record<string, number>
  skor: Record<string, UniteSkoru>
  tekrar: Record<string, TekrarKaydi>
  deneme: DenemeKaydi[]
  kart: Record<string, 'biliyorum' | 'tekrar'>
}

export const durum = reactive<Durum>({
  hazir: false,
  calistim: {},
  skor: {},
  tekrar: {},
  deneme: [],
  kart: {},
})

const ANAHTARLAR = ['calistim', 'skor', 'tekrar', 'deneme', 'kart'] as const

function oku<T>(anahtar: string, varsayilan: T): T {
  try {
    const ham = window.localStorage.getItem(ONEK + anahtar)
    return ham ? (JSON.parse(ham) as T) : varsayilan
  } catch {
    return varsayilan
  }
}

function yaz(anahtar: (typeof ANAHTARLAR)[number]) {
  try {
    window.localStorage.setItem(ONEK + anahtar, JSON.stringify(durum[anahtar]))
  } catch {
    /* depolama yok ya da dolu: sessizce geç */
  }
}

/** Bileşenlerin onMounted içinde çağırdığı tek seferlik yükleme (SSR'da window yok). */
export function yukle() {
  if (durum.hazir || typeof window === 'undefined') return
  durum.calistim = oku('calistim', {})
  durum.skor = oku('skor', {})
  durum.tekrar = oku('tekrar', {})
  durum.deneme = oku('deneme', [])
  durum.kart = oku('kart', {})
  durum.hazir = true
  window.addEventListener('storage', (e) => {
    if (!e.key?.startsWith(ONEK)) return
    const k = e.key.slice(ONEK.length) as (typeof ANAHTARLAR)[number]
    if (ANAHTARLAR.includes(k)) (durum as any)[k] = oku(k, k === 'deneme' ? [] : {})
  })
}

/**
 * Her cevap buradan geçer (ünite testi, deneme, tekrar testi):
 * yanlış → listeye eklenir / serisi sıfırlanır; listedeki soruya doğru → seri +1, seri 2 olunca çıkar.
 */
export function cevapKaydet(soruId: string, dogru: boolean) {
  const kayit = durum.tekrar[soruId]
  if (!dogru) {
    durum.tekrar[soruId] = {
      seri: 0,
      yanlis: (kayit?.yanlis ?? 0) + 1,
      eklendi: kayit?.eklendi ?? Date.now(),
    }
  } else if (kayit) {
    if (kayit.seri + 1 >= TEKRAR_CIKIS_SERISI) delete durum.tekrar[soruId]
    else durum.tekrar[soruId] = { ...kayit, seri: kayit.seri + 1 }
  } else {
    return
  }
  yaz('tekrar')
}

/** İçerik güncellenip silinen sorular listede asılı kalmasın diye */
export function tekrardanCikar(idler: string[]) {
  if (!idler.length) return
  idler.forEach((id) => delete durum.tekrar[id])
  yaz('tekrar')
}

export function tekrarTemizle(dersSlug?: string) {
  for (const id of Object.keys(durum.tekrar)) {
    if (!dersSlug || id.startsWith(dersSlug + '-')) delete durum.tekrar[id]
  }
  yaz('tekrar')
}

export function calistimDegistir(uniteId: string) {
  if (durum.calistim[uniteId]) delete durum.calistim[uniteId]
  else durum.calistim[uniteId] = Date.now()
  yaz('calistim')
}

export function skorKaydet(uniteId: string, dogru: number, toplam: number) {
  const onceki = durum.skor[uniteId]
  durum.skor[uniteId] = {
    dogru,
    toplam,
    enIyi: Math.max(onceki?.enIyi ?? 0, Math.round((dogru / toplam) * 100)),
    tarih: Date.now(),
  }
  yaz('skor')
}

export function denemeKaydet(kayit: DenemeKaydi) {
  durum.deneme = [kayit, ...durum.deneme].slice(0, 50)
  yaz('deneme')
}

export function kartIsaretle(kartId: string, deger: 'biliyorum' | 'tekrar' | null) {
  if (deger) durum.kart[kartId] = deger
  else delete durum.kart[kartId]
  yaz('kart')
}

export function tumunuSifirla() {
  durum.calistim = {}
  durum.skor = {}
  durum.tekrar = {}
  durum.deneme = []
  durum.kart = {}
  ANAHTARLAR.forEach(yaz)
}
