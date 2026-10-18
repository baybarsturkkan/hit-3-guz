<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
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
const sadeceBilinmeyen = ref(false)
const kapsam = ref<'hepsi' | 'vize' | number>('hepsi')
const yukleniyor = ref(true)

// Kart anahtarı ön yüz metninden türetilir; kart sırası değişse de işaretler korunur.
function ozet(metin: string) {
  let h = 0
  for (const c of metin) h = (h * 31 + c.charCodeAt(0)) | 0
  return (h >>> 0).toString(36)
}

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
const bilinen = computed(() => kartlar.value.filter((k) => durum.kart[k.anahtar] === 'biliyorum').length)
const mevcutUniteler = computed(() => [...new Set(kartlar.value.map((k) => k.unite))])

function git(adim: number) {
  const n = gorunen.value.length
  if (!n) return
  sira.value = (sira.value + adim + n) % n
  ters.value = false
}
function isaretle(deger: 'biliyorum' | 'tekrar') {
  if (!kart.value) return
  const anahtar = kart.value.anahtar
  kartIsaretle(anahtar, durum.kart[anahtar] === deger ? null : deger)
  // "Sadece bilmediklerim" açıkken bilinen kart listeden düşer; sıra kendiliğinden sonrakine geçer.
  if (!(sadeceBilinmeyen.value && deger === 'biliyorum')) git(1)
  ters.value = false
}
function karistirDeste() {
  kartlar.value = karistir(kartlar.value)
  sira.value = 0
  ters.value = false
}
function tus(e: KeyboardEvent) {
  if ((e.target as HTMLElement)?.tagName === 'SELECT') return
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault()
    ters.value = !ters.value
  } else if (e.key === 'ArrowRight') git(1)
  else if (e.key === 'ArrowLeft') git(-1)
}
</script>

<template>
  <section class="kutu-bilesen kartlar" @keydown="tus">
    <h2 v-if="id" :id="`kartlar-${id}`" tabindex="-1">Bilgi kartları</h2>
    <p v-if="yukleniyor" class="not">Kartlar yükleniyor…</p>
    <p v-else-if="!kartlar.length" class="not">
      {{ ders ? `${dersBul(ders)?.ad} için henüz kart yok.` : 'Bu ünite için henüz kart yok.' }}
    </p>
    <template v-else>
      <div class="kart-ayar">
        <select v-if="ders" v-model="kapsam" aria-label="Kapsam">
          <option value="hepsi">Tüm üniteler (final)</option>
          <option value="vize">Vize (1–{{ VIZE_SON_UNITE }})</option>
          <option v-for="u in mevcutUniteler" :key="u" :value="u">Ünite {{ u }}</option>
        </select>
        <label class="satir-ici"><input v-model="sadeceBilinmeyen" type="checkbox" /> Sadece bilmediklerim</label>
        <button type="button" class="dugme kucuk ikincil" @click="karistirDeste">Karıştır</button>
        <span class="not">{{ bilinen }} / {{ kartlar.length }} biliyorum</span>
      </div>

      <p v-if="!kart" class="not">Bu filtrede kart kalmadı. Hepsini biliyorsun!</p>
      <template v-else>
        <button
          type="button"
          class="kart"
          :class="{ ters, bilinen: durum.kart[kart.anahtar] === 'biliyorum', tekrar: durum.kart[kart.anahtar] === 'tekrar' }"
          :aria-label="ters ? 'Kartın ön yüzüne dön' : 'Kartı çevir'"
          @click="ters = !ters"
        >
          <span class="kart-ust">
            <span v-if="ders">Ünite {{ kart.unite }}</span>
            <span>{{ sira + 1 }} / {{ gorunen.length }}</span>
          </span>
          <span class="kart-metin" v-html="bicimle(ters ? kart.arka : kart.on)" />
          <span class="kart-ipucu">{{ ters ? 'cevap' : 'çevirmek için dokun' }}</span>
        </button>
        <div class="kart-dugmeler">
          <button type="button" class="dugme ikincil" aria-label="Önceki kart" @click="git(-1)">←</button>
          <button type="button" class="dugme tekrar-et" @click="isaretle('tekrar')">Tekrar et</button>
          <button type="button" class="dugme biliyorum" @click="isaretle('biliyorum')">Biliyorum</button>
          <button type="button" class="dugme ikincil" aria-label="Sonraki kart" @click="git(1)">→</button>
        </div>
      </template>
    </template>
  </section>
</template>
