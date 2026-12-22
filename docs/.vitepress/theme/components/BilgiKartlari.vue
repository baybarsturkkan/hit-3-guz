<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { dersBul, uniteCoz, uniteId, VIZE_SON_UNITE } from '../../dersler'
import { durum, kartIsaretle, yukle } from '../store'
import { bicimle, karistir, uniteVarMi, uniteYukle, type Kart } from '../veri'

/** id verilirse tek ünitenin kartları; ders verilirse dersin tüm destesi (ünite filtreli). */
const props = defineProps<{ id?: string; ders?: string }>()

interface DesteKarti extends Kart {
  anahtar: string
  unite: number
}

const kartlar = ref<DesteKarti[]>([])
const sira = ref(0)
const ters = ref(false)
/** Kart metninin giriş animasyonu: çevirme ya da ileri/geri geçiş */
const hareket = ref<'cevir' | 'ileri' | 'geri'>('ileri')
const sadeceBilinmeyen = ref(false)
const kapsam = ref<'hepsi' | 'vize' | number>('hepsi')
const yukleniyor = ref(true)

// Ekran okuyucu duyuruları (görünmez canlı bölge) ve odak hedefleri
const duyuru = ref('')
const kartDugmesi = ref<HTMLButtonElement | null>(null)
const bosMesaj = ref<HTMLElement | null>(null)
const etiketId = `kart-kapsam-${useId()}`
let duyuruZamani: ReturnType<typeof setTimeout> | undefined

// Kart anahtarı ön yüz metninden türetilir; kart sırası değişse de işaretler korunur.
function ozet(metin: string) {
  let h = 0
  for (const c of metin) h = (h * 31 + c.charCodeAt(0)) | 0
  return (h >>> 0).toString(36)
}

/** "5'i", "2'si", "3'ü"… (14 üniteden 5'i) */
function kacinin(n: number) {
  const b = n % 10
  const o = Math.floor(n / 10) % 10
  const y = Math.floor(n / 100) % 10
  let ek = n === 0 ? 'ı' : 'i'
  if (b) ek = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][b]
  else if (o) ek = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][o]
  else if (y) ek = 'ü'
  return `${n}'${ek}`
}

/** Kart metninin okunacak düz hâli (kalın işaretleri ve satır sonları temizlenir). */
function duz(metin: string) {
  return metin.replace(/\*\*/g, '').replace(/\s*\n+\s*/g, ' ').trim()
}

function duyur(metin: string) {
  duyuru.value = ''
  clearTimeout(duyuruZamani)
  // Aynı metin art arda gelse de yeniden okunsun diye önce boşaltılır.
  duyuruZamani = setTimeout(() => (duyuru.value = metin), 80)
}
onBeforeUnmount(() => clearTimeout(duyuruZamani))

const slug = computed(() => props.ders ?? uniteCoz(props.id ?? '').slug)

async function yukleKartlar() {
  yukleniyor.value = true
  const uniteler = props.id
    ? [uniteCoz(props.id).unite]
    : Array.from({ length: 14 }, (_, i) => i + 1).filter((u) => uniteVarMi(slug.value, u))
  const veriler = await Promise.all(uniteler.map((u) => uniteYukle(slug.value, u)))
  kartlar.value = veriler.flatMap((v, i) =>
    (v?.kartlar ?? []).map((k) => ({ ...k, unite: uniteler[i], anahtar: `${uniteId(slug.value, uniteler[i])}:${ozet(k.on)}` })),
  )
  sira.value = 0
  ters.value = false
  yukleniyor.value = false
}

onMounted(() => {
  yukle()
  yukleKartlar()
})
watch(() => props.ders, yukleKartlar)

const gorunen = computed(() =>
  kartlar.value.filter((k) => {
    if (sadeceBilinmeyen.value && durum.kart[k.anahtar] === 'biliyorum') return false
    if (kapsam.value === 'vize') return k.unite <= VIZE_SON_UNITE
    if (typeof kapsam.value === 'number') return k.unite === kapsam.value
    return true
  }),
)
watch(gorunen, () => {
  if (sira.value >= gorunen.value.length) sira.value = 0
})
const kart = computed(() => gorunen.value[sira.value])

/**
 * Filtre (kapsam / sadece bilmediklerim) değişince sıra numarası değil, desteki yer korunur:
 * o anki kart yeni listede varsa onda kalınır, yoksa destede ondan sonra gelen ilk karta geçilir.
 */
function yeriKoru(degistir: () => void) {
  const onceki = kart.value
  const tumSira = new Map(kartlar.value.map((k, i) => [k, i]))
  const eskiYer = onceki ? tumSira.get(onceki)! : -1
  degistir()
  const i = eskiYer < 0 ? -1 : gorunen.value.findIndex((k) => tumSira.get(k)! >= eskiYer)
  sira.value = i >= 0 ? i : 0
  if (kart.value !== onceki) ters.value = false
}
const kapsamSecim = computed({
  get: () => kapsam.value,
  set: (v) => yeriKoru(() => (kapsam.value = v)),
})
const sadeceBilinmeyenSecim = computed({
  get: () => sadeceBilinmeyen.value,
  set: (v) => yeriKoru(() => (sadeceBilinmeyen.value = v)),
})
const bilinen = computed(() => kartlar.value.filter((k) => durum.kart[k.anahtar] === 'biliyorum').length)
const mevcutUniteler = computed(() => [...new Set(kartlar.value.map((k) => k.unite))])

const bilinenMetni = computed(() =>
  bilinen.value
    ? `${kartlar.value.length} karttan ${kacinin(bilinen.value)} biliniyor.`
    : `Biliyorum olarak işaretlenmiş kart yok, toplam ${kartlar.value.length} kart.`,
)
function konumMetni() {
  if (!kart.value) return ''
  return `Kart ${sira.value + 1}, toplam ${gorunen.value.length}` + (props.ders ? `, ünite ${kart.value.unite}` : '')
}
function kartDuyurusu() {
  return kart.value ? `${konumMetni()}. ${duz(kart.value.on)}` : ''
}
const isaretMetni = computed(() => {
  const d = kart.value ? durum.kart[kart.value.anahtar] : undefined
  return d === 'biliyorum' ? 'Biliyorum olarak işaretli.' : d === 'tekrar' ? 'Tekrar et olarak işaretli.' : ''
})
const sonMetni = 'Destenin sonuna gelindi, başa dönüldü.'

/** İlerler; başa sarıldıysa true döner. */
function git(adim: number) {
  const n = gorunen.value.length
  if (!n) return false
  const onceki = sira.value
  hareket.value = adim < 0 ? 'geri' : 'ileri'
  sira.value = (sira.value + adim + n) % n
  ters.value = false
  return adim > 0 && n > 1 && sira.value < onceki
}
function gez(adim: number) {
  const basaDondu = git(adim)
  duyur((basaDondu ? `${sonMetni} ${bilinenMetni.value} ` : '') + kartDuyurusu())
}
function cevir() {
  hareket.value = 'cevir'
  ters.value = !ters.value
  if (kart.value) duyur(ters.value ? `Cevap: ${duz(kart.value.arka)}` : `Ön yüz: ${duz(kart.value.on)}`)
}
function isaretle(deger: 'biliyorum' | 'tekrar') {
  if (!kart.value) return
  const anahtar = kart.value.anahtar
  const kaldir = durum.kart[anahtar] === deger
  hareket.value = 'ileri'
  kartIsaretle(anahtar, kaldir ? null : deger)
  let basaDondu = false
  // "Sadece bilmediklerim" açıkken bilinen kart listeden düşer; sıra kendiliğinden sonrakine geçer.
  if (!(sadeceBilinmeyen.value && deger === 'biliyorum')) basaDondu = git(1)
  else basaDondu = gorunen.value.length > 0 && sira.value >= gorunen.value.length && sira.value > 0
  ters.value = false

  let metin = kaldir ? 'İşaret kaldırıldı.' : deger === 'biliyorum' ? 'Biliyorum olarak işaretlendi.' : 'Tekrar et olarak işaretlendi.'
  if (!gorunen.value.length) metin += ` Deste bitti. ${bilinenMetni.value}`
  else if (basaDondu) metin += ` ${sonMetni} ${bilinenMetni.value}`
  duyur(metin)
  // Odak yeni karta (ya da deste bittiyse bilgi satırına) taşınır; kartın ön yüzü odakla okunur.
  nextTick(() => (kartDugmesi.value ?? bosMesaj.value)?.focus())
}
function karistirDeste() {
  kartlar.value = karistir(kartlar.value)
  sira.value = 0
  ters.value = false
  nextTick(() => duyur(`Deste karıştırıldı. ${kartDuyurusu()}`))
}
watch([kapsam, sadeceBilinmeyen], () => {
  nextTick(() => duyur(gorunen.value.length ? `${gorunen.value.length} kart gösteriliyor.` : 'Bu filtrede kart kalmadı.'))
})
function tus(e: KeyboardEvent) {
  const hedef = (e.target as HTMLElement)?.tagName
  if (hedef === 'SELECT' || hedef === 'INPUT' || hedef === 'TEXTAREA') return
  if (e.key === ' ' || e.key === 'Enter') {
    // Düğme ve bağlantılar kendi işini yapsın (kart düğmesi tıklamayla çevrilir).
    if (hedef === 'BUTTON' || hedef === 'A') return
    e.preventDefault()
    cevir()
  } else if (e.key === 'ArrowRight') gez(1)
  else if (e.key === 'ArrowLeft') gez(-1)
}
</script>

<template>
  <section class="kutu-bilesen kartlar" @keydown="tus">
    <h2 v-if="id" :id="`kartlar-${id}`" tabindex="-1">Bilgi kartları</h2>
    <p class="sr-only" aria-live="polite" aria-atomic="true">{{ duyuru }}</p>
    <p v-if="yukleniyor" class="not bekleme">Kartlar yükleniyor…</p>
    <p v-else-if="!kartlar.length" class="not">
      {{ ders ? `${dersBul(ders)?.ad} için henüz kart yok.` : 'Bu ünite için henüz kart yok.' }}
    </p>
    <template v-else>
      <div class="kart-ayar">
        <template v-if="ders">
          <label :for="etiketId" class="sr-only">Ünite kapsamı</label>
          <select :id="etiketId" v-model="kapsamSecim">
            <option value="hepsi">Tüm üniteler (final)</option>
            <option value="vize">Vize (1–{{ VIZE_SON_UNITE }})</option>
            <option v-for="u in mevcutUniteler" :key="u" :value="u">Ünite {{ u }}</option>
          </select>
        </template>
        <label class="satir-ici"><input v-model="sadeceBilinmeyenSecim" type="checkbox" /> Sadece bilmediklerim</label>
        <button type="button" class="dugme kucuk ikincil" @click="karistirDeste">Karıştır</button>
        <span class="not"><span aria-hidden="true">{{ bilinen }} / {{ kartlar.length }} biliyorum</span><span class="sr-only">{{ bilinenMetni }}</span></span>
      </div>

      <p v-if="!kart" ref="bosMesaj" class="not" tabindex="-1">
        Bu filtrede kart kalmadı. Hepsini biliyorsun!<span class="sr-only"> {{ bilinenMetni }}</span>
      </p>
      <template v-else>
        <button
          ref="kartDugmesi"
          type="button"
          class="kart"
          :class="{ ters, bilinen: durum.kart[kart.anahtar] === 'biliyorum', tekrar: durum.kart[kart.anahtar] === 'tekrar' }"
          @click="cevir"
        >
          <span class="kart-ust" aria-hidden="true">
            <span v-if="ders">Ünite {{ kart.unite }}</span>
            <span>{{ sira + 1 }} / {{ gorunen.length }}</span>
          </span>
          <span class="sr-only">{{ konumMetni() }}. {{ ters ? 'Cevap:' : 'Ön yüz:' }}</span>
          <span :key="`${kart.anahtar}-${ters}`" class="kart-metin" :class="hareket" v-html="bicimle(ters ? kart.arka : kart.on)" />
          <span v-if="isaretMetni" class="sr-only">{{ isaretMetni }}</span>
          <span class="kart-ipucu" aria-hidden="true">{{ ters ? 'cevap' : 'çevirmek için dokun' }}</span>
          <span class="sr-only">{{ ters ? 'Ön yüze dönmek için bas.' : 'Cevabı görmek için bas.' }}</span>
        </button>
        <div class="kart-dugmeler">
          <button type="button" class="dugme ikincil" aria-label="Önceki kart" @click="gez(-1)"><span aria-hidden="true">←</span></button>
          <button type="button" class="dugme tekrar-et" @click="isaretle('tekrar')">
            Tekrar et<span class="sr-only">, sonraki karta geç</span>
          </button>
          <button type="button" class="dugme biliyorum" @click="isaretle('biliyorum')">
            Biliyorum<span class="sr-only">, sonraki karta geç</span>
          </button>
          <button type="button" class="dugme ikincil" aria-label="Sonraki kart" @click="gez(1)"><span aria-hidden="true">→</span></button>
        </div>
      </template>
    </template>
  </section>
</template>

<style scoped>
/* Ders değişip kartlar yüklenirken altındaki içerik zıplamasın. */
.kartlar {
  min-height: 300px;
}
/* Program yoluyla odaklanan bilgi satırında fare/dokunma sonrası çerçeve çıkmasın. */
p[tabindex='-1']:focus:not(:focus-visible) {
  outline: none;
}
</style>
