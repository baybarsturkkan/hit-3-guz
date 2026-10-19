// İçerik doğrulayıcı.
//   npm run kontrol                 → tüm dersler (yazılmamış üniteler uyarı)
//   npm run kontrol -- tv           → tek ders
//   npm run kontrol -- tv --tam     → 14 ünitenin hepsi zorunlu
// Kaynak metin (kaynaklar/_metin) yerelde varsa birebir kopya taraması da yapılır; CI'da atlanır.
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

const KOK = path.resolve(import.meta.dirname, '..')
const DOCS = path.join(KOK, 'docs')
const METIN = path.join(KOK, 'kaynaklar', '_metin')
const DERSLER = JSON.parse(fs.readFileSync(path.join(DOCS, '.vitepress', 'dersler.json'), 'utf8'))
const VIZE_SON = 7

const argv = process.argv.slice(2)
const tam = argv.includes('--tam')
const secilen = argv.filter((a) => !a.startsWith('--'))
for (const s of secilen) {
  if (!DERSLER.some((d) => d.slug === s)) {
    console.error(`Bilinmeyen ders: ${s} (geçerli: ${DERSLER.map((d) => d.slug).join(', ')})`)
    process.exit(2)
  }
}

const hatalar = []
const uyarilar = []
const hata = (yer, m) => hatalar.push(`${yer}: ${m}`)
const uyari = (yer, m) => uyarilar.push(`${yer}: ${m}`)
const iki = (n) => String(n).padStart(2, '0')
const rel = (p) => path.relative(KOK, p).replaceAll('\\', '/')

const IZINLI_ETIKET = new Set(['UniteSorulari', 'BilgiKartlari', 'CalistimButonu', 'br', 'sup', 'sub', 'kbd', 'mark', 'small'])
const ZORUNLU_BOLUM = ['Bu ünitede', 'Kısaca', 'Karıştırılan kavramlar', 'Anahtar kavramlar']
const ONEMLI_BASLIK = /^:::\s*tip\s+Sınav için önemli\s*$/
const MADDE = /^(?:[-*+]|\d+[.)])\s+\S/

/** "Sınav için önemli" kutularındaki maddeler: ["1.1", "1.2", "2.1", ...] */
function onemliMaddeler(govde, yer) {
  const maddeler = []
  let kutu = 0
  let madde = 0
  let icinde = false
  let kod = false
  for (const satir of govde.split(/\r?\n/)) {
    if (/^```/.test(satir)) kod = !kod
    if (kod) continue
    if (!icinde && ONEMLI_BASLIK.test(satir)) {
      icinde = true
      kutu++
      madde = 0
    } else if (icinde && /^:::\s*$/.test(satir)) {
      if (madde === 0) hata(yer, `${kutu}. "Sınav için önemli" kutusunda madde yok (her bilgi "- " ile ayrı madde olmalı)`)
      icinde = false
    } else if (icinde && MADDE.test(satir)) {
      madde++
      maddeler.push(`${kutu}.${madde}`)
    }
  }
  if (icinde) hata(yer, `${kutu}. "Sınav için önemli" kutusu kapatılmamış (":::" eksik)`)
  if (kutu === 0) hata(yer, '"::: tip Sınav için önemli" kutusu yok')
  return maddeler
}

function mdKontrol(dosya, slug, n) {
  const yer = rel(dosya)
  const id = `${slug}-${iki(n)}`
  const ham = fs.readFileSync(dosya, 'utf8')
  let fm
  try {
    fm = matter(ham)
  } catch (e) {
    hata(yer, `frontmatter okunamadı: ${e.message}`)
    return { maddeler: [], metin: '' }
  }
  const { data, content } = fm
  if (!data.title || typeof data.title !== 'string') hata(yer, 'frontmatter: title yok')
  if (data.ders !== slug) hata(yer, `frontmatter: ders "${slug}" olmalı`)
  if (data.unite !== n) hata(yer, `frontmatter: unite ${n} olmalı`)
  const sinav = n <= VIZE_SON ? 'vize' : 'final'
  if (data.sinav !== sinav) hata(yer, `frontmatter: sinav "${sinav}" olmalı`)

  for (const b of ZORUNLU_BOLUM) {
    if (!new RegExp(`^##\\s+${b}\\s*$`, 'mi').test(content)) hata(yer, `"## ${b}" bölümü yok`)
  }
  for (const c of ['UniteSorulari', 'BilgiKartlari', 'CalistimButonu']) {
    if (!new RegExp(`<${c}\\s+id="${id}"\\s*/>`).test(content)) hata(yer, `<${c} id="${id}" /> yok`)
  }
  if (/\{\{|\}\}/.test(content)) hata(yer, '"{{" veya "}}" kullanılmış (Vue derlemesini bozar)')
  for (const m of content.matchAll(/<\/?([A-Za-z][\w-]*)/g)) {
    if (!IZINLI_ETIKET.has(m[1])) hata(yer, `izin verilmeyen etiket "<${m[1]}" (metinde "<" yerine "‹" ya da "küçüktür" yaz)`)
  }
  if (content.includes('=== SAYFA')) hata(yer, 'kaynak metin işareti ("=== SAYFA") kalmış')
  return { maddeler: onemliMaddeler(content, yer), metin: content }
}

const tumIdler = new Map()

function jsonKontrol(dosya, slug, n, maddeler) {
  const yer = rel(dosya)
  let v
  try {
    v = JSON.parse(fs.readFileSync(dosya, 'utf8'))
  } catch (e) {
    hata(yer, `JSON okunamadı: ${e.message}`)
    return { sorular: 0, kartlar: 0, metinler: [] }
  }
  const metinler = []
  if (v.unite !== n) hata(yer, `"unite" ${n} olmalı`)

  const kartlar = Array.isArray(v.kartlar) ? v.kartlar : []
  if (!Array.isArray(v.kartlar)) hata(yer, '"kartlar" dizisi yok')
  if (kartlar.length < 8) hata(yer, `en az 8 bilgi kartı olmalı (${kartlar.length})`)
  const onYuzler = new Set()
  kartlar.forEach((k, i) => {
    if (!k?.on?.trim() || !k?.arka?.trim()) hata(yer, `kart ${i + 1}: "on" ve "arka" dolu olmalı`)
    else {
      if (onYuzler.has(k.on.trim())) uyari(yer, `kart ${i + 1}: aynı ön yüz tekrar ediyor`)
      onYuzler.add(k.on.trim())
      metinler.push(k.on, k.arka)
    }
  })

  const sorular = Array.isArray(v.sorular) ? v.sorular : []
  if (!Array.isArray(v.sorular)) hata(yer, '"sorular" dizisi yok')
  if (sorular.length < 10) hata(yer, `en az 10 soru olmalı (${sorular.length})`)
  const idDeseni = new RegExp(`^${slug}-${iki(n)}-\\d{2,3}$`)
  const konum = [0, 0, 0, 0, 0]
  const kapsanan = new Set()
  let uniteSonuSay = 0
  const uniteSonuNo = new Set()
  sorular.forEach((s, i) => {
    const sy = `${yer} soru ${i + 1}${s?.id ? ` (${s.id})` : ''}`
    if (!idDeseni.test(s?.id ?? '')) hata(sy, `id "${slug}-${iki(n)}-NN" biçiminde olmalı`)
    else if (tumIdler.has(s.id)) hata(sy, `id tekrar ediyor (ayrıca: ${tumIdler.get(s.id)})`)
    else tumIdler.set(s.id, yer)
    if (!s?.soru?.trim()) hata(sy, '"soru" boş')
    if (!Array.isArray(s?.secenekler) || s.secenekler.length !== 5) hata(sy, 'tam 5 seçenek olmalı')
    else {
      if (s.secenekler.some((x) => typeof x !== 'string' || !x.trim())) hata(sy, 'boş seçenek var')
      const norm = s.secenekler.map((x) => String(x).trim().toLocaleLowerCase('tr'))
      if (new Set(norm).size !== 5) hata(sy, 'aynı seçenek iki kez yazılmış')
      if (s.secenekler.some((x) => /^[A-E][).]\s/.test(String(x)))) hata(sy, 'seçeneklere "A)" gibi harf yazma; site ekliyor')
    }
    if (!Number.isInteger(s?.cevap) || s.cevap < 0 || s.cevap > 4) hata(sy, '"cevap" 0–4 arası tam sayı olmalı (0 = A)')
    else konum[s.cevap]++
    if (!s?.aciklama?.trim()) hata(sy, '"aciklama" boş')
    if (s?.onemli !== undefined && !Array.isArray(s.onemli)) hata(sy, '"onemli" dizi olmalı')
    for (const o of s?.onemli ?? []) {
      if (!maddeler.includes(o)) hata(sy, `"onemli": "${o}" diye bir kutu maddesi yok`)
      kapsanan.add(o)
    }
    if (s?.tur !== undefined && !['unite-sonu', 'yz'].includes(s.tur)) hata(sy, '"tur" "unite-sonu" ya da "yz" olmalı')
    if (s?.tur === 'unite-sonu') {
      uniteSonuSay++
      if (!(Number.isInteger(s.uniteSonu) && s.uniteSonu >= 1)) hata(sy, '"uniteSonu" (kitaptaki soru no) pozitif tam sayı olmalı')
      else if (uniteSonuNo.has(s.uniteSonu)) uyari(sy, `"uniteSonu": ${s.uniteSonu} başka bir soruya da verilmiş`)
      else uniteSonuNo.add(s.uniteSonu)
    } else if (s?.uniteSonu !== undefined) hata(sy, '"uniteSonu" yalnızca "tur": "unite-sonu" ile kullanılır')
    metinler.push(s?.soru ?? '', ...(s?.secenekler ?? []), s?.aciklama ?? '')
  })
  const eksik = maddeler.filter((m) => !kapsanan.has(m))
  if (eksik.length) hata(yer, `soruyla sınanmayan "Sınav için önemli" maddeleri: ${eksik.join(', ')}`)
  if (sorular.length >= 10) {
    const enCok = Math.max(...konum)
    if (enCok / sorular.length > 0.4) uyari(yer, `doğru şıklar dengesiz (A–E: ${konum.join('/')})`)
    if (konum.includes(0)) uyari(yer, `hiç doğru cevap olmayan şık var (A–E: ${konum.join('/')})`)
  }
  return { sorular: sorular.length, kartlar: kartlar.length, metinler, uniteSonu: uniteSonuSay }
}

// ---- birebir kopya taraması ----
const PENCERE = 12
const kelimeler = (t) =>
  t
    .toLocaleLowerCase('tr')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)

function kopyaTara(kaynakDosya, metin, yer) {
  const kaynak = kelimeler(fs.readFileSync(kaynakDosya, 'utf8'))
  const grams = new Set()
  for (let i = 0; i + PENCERE <= kaynak.length; i++) grams.add(kaynak.slice(i, i + PENCERE).join(' '))
  const k = kelimeler(metin)
  const isaret = new Uint8Array(k.length)
  for (let i = 0; i + PENCERE <= k.length; i++) {
    if (grams.has(k.slice(i, i + PENCERE).join(' '))) isaret.fill(1, i, i + PENCERE)
  }
  for (let i = 0; i < k.length; ) {
    if (!isaret[i]) {
      i++
      continue
    }
    let j = i
    while (j < k.length && isaret[j]) j++
    const ornek = `"${k.slice(i, Math.min(j, i + 10)).join(' ')}…" (${j - i} kelime)`
    if (j - i >= 25) hata(yer, `kaynakla birebir aynı uzun bölüm: ${ornek}`)
    else uyari(yer, `kaynakla birebir aynı ifade: ${ornek}`)
    i = j
  }
}

// ---- çıkmış sorulardan uyarlanan deneme havuzu: docs/<ders>/data/cikmis.json ----
function cikmisKontrol(d) {
  const dosya = path.join(DOCS, d.slug, 'data', 'cikmis.json')
  if (!fs.existsSync(dosya)) return null
  const yer = rel(dosya)
  let v
  try {
    v = JSON.parse(fs.readFileSync(dosya, 'utf8'))
  } catch (e) {
    hata(yer, `JSON okunamadı: ${e.message}`)
    return null
  }
  const sorular = Array.isArray(v.sorular) ? v.sorular : []
  if (!sorular.length) hata(yer, '"sorular" boş')
  const idDeseni = new RegExp(`^${d.slug}-cikmis-\\d{3}$`)
  const konum = [0, 0, 0, 0, 0]
  const metinler = []
  const uniteSay = new Map()
  sorular.forEach((s, i) => {
    const sy = `${yer} soru ${i + 1}${s?.id ? ` (${s.id})` : ''}`
    if (!idDeseni.test(s?.id ?? '')) hata(sy, `id "${d.slug}-cikmis-NNN" biçiminde olmalı`)
    else if (tumIdler.has(s.id)) hata(sy, `id tekrar ediyor (ayrıca: ${tumIdler.get(s.id)})`)
    else tumIdler.set(s.id, yer)
    if (!s?.soru?.trim()) hata(sy, '"soru" boş')
    if (!Array.isArray(s?.secenekler) || s.secenekler.length !== 5) hata(sy, 'tam 5 seçenek olmalı')
    else {
      if (s.secenekler.some((x) => typeof x !== 'string' || !x.trim())) hata(sy, 'boş seçenek var')
      if (new Set(s.secenekler.map((x) => String(x).trim().toLocaleLowerCase('tr'))).size !== 5) hata(sy, 'aynı seçenek iki kez yazılmış')
    }
    if (!Number.isInteger(s?.cevap) || s.cevap < 0 || s.cevap > 4) hata(sy, '"cevap" 0–4 arası tam sayı olmalı')
    else konum[s.cevap]++
    if (!s?.aciklama?.trim()) hata(sy, '"aciklama" boş')
    if (!['vize', 'final'].includes(s?.sinav)) hata(sy, '"sinav" "vize" ya da "final" olmalı')
    if (s?.unite !== undefined && !(Number.isInteger(s.unite) && s.unite >= 1 && s.unite <= 14)) hata(sy, '"unite" 1–14 olmalı')
    if (!Array.isArray(s?.kaynak) || !s.kaynak.length) hata(sy, '"kaynak" (çıktığı sınavlar ya da "Ek soru") dolu dizi olmalı')
    if (s?.unite) uniteSay.set(s.unite, (uniteSay.get(s.unite) ?? 0) + 1)
    metinler.push(s?.soru ?? '', ...(s?.secenekler ?? []), s?.aciklama ?? '')
  })
  const enCok = Math.max(...konum)
  if (sorular.length >= 10 && enCok / sorular.length > 0.35) uyari(yer, `doğru şıklar dengesiz (A–E: ${konum.join('/')})`)
  // Not: çıkmış ve ünite sonu soruları birebir yayımlanabilir; sorular için kaynakla kopya taraması yapılmaz.
  const ek = sorular.filter((s) => Array.isArray(s?.kaynak) && s.kaynak.every((k) => k === 'Ek soru')).length
  const dagilim = [...uniteSay.entries()].sort((a, b) => a[0] - b[0]).map(([u, n]) => `${u}:${n}`).join(' ')
  return `${sorular.length - ek} çıkmış + ${ek} ek (yz) · konum ${konum.join('/')} · ünite ${dagilim || '-'}`
}

// ---- docs altında kaynak dosya olmamalı ----
function tara(klasor) {
  for (const g of fs.readdirSync(klasor, { withFileTypes: true })) {
    const p = path.join(klasor, g.name)
    if (g.isDirectory()) {
      if (!['cache', 'dist', 'node_modules'].includes(g.name)) tara(p)
    } else if (/\.(pdf|txt)$/i.test(g.name)) hata(rel(p), 'docs/ altında PDF/TXT olamaz (kaynak dosyalar yayınlanmaz)')
  }
}
tara(DOCS)

// ---- ana döngü ----
const ozet = []
for (const d of DERSLER) {
  // Benzersiz id kontrolü için seçilmeyen derslerin id'leri de okunur, ama raporlanmaz.
  const raporla = !secilen.length || secilen.includes(d.slug)
  const oncekiHata = hatalar.length
  const oncekiUyari = uyarilar.length
  let hazir = 0
  let soru = 0
  let kart = 0
  let uniteSonu = 0
  for (let n = 1; n <= 14; n++) {
    const md = path.join(DOCS, d.slug, `${iki(n)}.md`)
    const js = path.join(DOCS, d.slug, 'data', `u${iki(n)}.json`)
    const mdVar = fs.existsSync(md)
    const jsVar = fs.existsSync(js)
    if (!mdVar && !jsVar) {
      if (tam && raporla) hata(`${d.slug} ünite ${n}`, 'yazılmamış')
      continue
    }
    if (!mdVar) {
      hata(rel(js), `${iki(n)}.md yok`)
      continue
    }
    if (!jsVar) {
      hata(rel(md), `data/u${iki(n)}.json yok`)
      continue
    }
    hazir++
    const { maddeler, metin } = mdKontrol(md, d.slug, n)
    const j = jsonKontrol(js, d.slug, n, maddeler)
    soru += j.sorular
    kart += j.kartlar
    uniteSonu += j.uniteSonu
    const kaynak = path.join(METIN, d.slug, `u${iki(n)}.txt`)
    if (raporla && fs.existsSync(kaynak)) {
      kopyaTara(kaynak, metin, rel(md))
    }
  }
  const cikmisOzet = cikmisKontrol(d)
  if (!raporla) {
    hatalar.length = oncekiHata
    uyarilar.length = oncekiUyari
    continue
  }
  ozet.push(
    `${d.kisa.padEnd(18)} ${String(hazir).padStart(2)}/14 ünite · ${String(soru).padStart(4)} soru (${uniteSonu} ünite sonu + ${soru - uniteSonu} yz) · ${String(kart).padStart(4)} kart`,
  )
  if (cikmisOzet) ozet.push(`${''.padEnd(18)} ${cikmisOzet}`)
}

console.log(ozet.join('\n'))
if (!fs.existsSync(METIN)) console.log('(kaynaklar/_metin yok: birebir kopya taraması atlandı)')
if (uyarilar.length) console.log(`\nUyarılar (${uyarilar.length}):\n  ` + uyarilar.join('\n  '))
if (hatalar.length) {
  console.log(`\nHatalar (${hatalar.length}):\n  ` + hatalar.join('\n  '))
  process.exit(1)
}
console.log('\nKontrol başarılı.')
