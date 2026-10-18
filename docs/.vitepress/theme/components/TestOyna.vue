<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { cevapKaydet, durum, yukle } from '../store'
import { HARFLER, bicimle, uniteVarMi, type KonumluSoru } from '../veri'
import { dersBul, iki } from '../../dersler'

const props = withDefaults(
  defineProps<{
    sorular: KonumluSoru[]
    /** aninda: her cevaptan sonra doğru/yanlış gösterilir · sinav: sonuçlar en sonda */
    mod?: 'aninda' | 'sinav'
    sureSn?: number
    etiketGoster?: boolean
  }>(),
  { mod: 'aninda', sureSn: 0, etiketGoster: false },
)
const emit = defineEmits<{
  bitti: [sonuc: { dogru: number; toplam: number; sureSn: number }]
  yeniden: []
}>()

const sira = ref(0)
const cevaplar = ref<(number | null)[]>([])
const bitti = ref(false)
const sadeceYanlis = ref(false)
const gecen = ref(0)
/** Bu test sırasında art arda 2. doğruyu alıp tekrar listesinden çıkan sorular */
const cikanlar = ref(new Set<string>())
let zamanlayici: ReturnType<typeof setInterval> | undefined

function baslat() {
  sira.value = 0
  cevaplar.value = props.sorular.map(() => null)
  bitti.value = false
  sadeceYanlis.value = false
  cikanlar.value = new Set()
  gecen.value = 0
  clearInterval(zamanlayici)
  zamanlayici = setInterval(() => {
    if (bitti.value) return
    gecen.value++
    if (props.sureSn && gecen.value >= props.sureSn) bitir(true)
  }, 1000)
}

onMounted(() => {
  yukle()
  baslat()
})
onBeforeUnmount(() => clearInterval(zamanlayici))
watch(() => props.sorular, baslat)

const soru = computed(() => props.sorular[sira.value])
const secili = computed(() => cevaplar.value[sira.value] ?? null)
const kilitli = computed(() => bitti.value || (props.mod === 'aninda' && secili.value !== null))
const dogruSayisi = computed(() => props.sorular.filter((s, i) => cevaplar.value[i] === s.cevap).length)
const cevaplanan = computed(() => cevaplar.value.filter((c) => c !== null).length)
const kalanSn = computed(() => Math.max(0, props.sureSn - gecen.value))
const yuzde = computed(() => (props.sorular.length ? Math.round((dogruSayisi.value / props.sorular.length) * 100) : 0))

function sec(i: number) {
  if (kilitli.value) return
  cevaplar.value[sira.value] = i
  if (props.mod === 'aninda') {
    const id = soru.value.id
    const listedeydi = !!durum.tekrar[id]
    cevapKaydet(id, i === soru.value.cevap)
    if (listedeydi && !durum.tekrar[id]) cikanlar.value.add(id)
  }
}

function ileri() {
  if (sira.value < props.sorular.length - 1) sira.value++
  else if (props.mod === 'aninda') bitir()
}
function geri() {
  if (sira.value > 0) sira.value--
}

function bitir(sureDoldu = false) {
  if (bitti.value) return
  if (props.mod === 'sinav' && !sureDoldu) {
    const bos = props.sorular.length - cevaplanan.value
    if (bos > 0 && !window.confirm(`${bos} soru boş. Yine de sınavı bitirmek istiyor musun?`)) return
  }
  if (props.mod === 'sinav') {
    // Boş bırakılan sorular da yanlış sayılır ve tekrar listesine girer.
    props.sorular.forEach((s, i) => cevapKaydet(s.id, cevaplar.value[i] === s.cevap))
  }
  bitti.value = true
  clearInterval(zamanlayici)
  emit('bitti', { dogru: dogruSayisi.value, toplam: props.sorular.length, sureSn: gecen.value })
}

function tus(e: KeyboardEvent) {
  if (bitti.value || !soru.value) return
  const hedef = e.target as HTMLElement
  if (hedef && ['INPUT', 'TEXTAREA', 'SELECT'].includes(hedef.tagName)) return
  const harf = HARFLER.indexOf(e.key.toUpperCase())
  const rakam = Number(e.key) - 1
  if (harf >= 0) sec(harf)
  else if (rakam >= 0 && rakam < 5) sec(rakam)
  else if (e.key === 'ArrowRight' || (e.key === 'Enter' && secili.value !== null)) ileri()
  else if (e.key === 'ArrowLeft') geri()
}

const sureYazi = (sn: number) => `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`
/** "Ek soru" bir sınav adı değil: çıkmış soru havuzuna eksik konular için eklenen soru. */
const sinavlar = (s: KonumluSoru) => (s.kaynak ?? []).filter((k) => k !== 'Ek soru')
const etiket = (s: KonumluSoru) =>
  [
    dersBul(s.ders)?.kisa ?? s.ders,
    s.unite ? `Ünite ${s.unite}` : '',
    s.kaynak ? (sinavlar(s).length ? 'Çıkmış soru' : 'Ek soru') : '',
  ]
    .filter(Boolean)
    .join(' · ')
// Ünitesi bilinmeyen ya da henüz yazılmamış ünitedeki soru ders sayfasına bağlanır.
const uniteLink = (s: KonumluSoru) =>
  withBase(s.unite && uniteVarMi(s.ders, s.unite) ? `/${s.ders}/${iki(s.unite)}` : `/${s.ders}/`)
const tekrardaMi = (id: string) => !!durum.tekrar[id]

const sonucListesi = computed(() =>
  props.sorular
    .map((s, i) => ({ s, i, c: cevaplar.value[i] }))
    .filter((x) => !sadeceYanlis.value || x.c !== x.s.cevap),
)

function secenekSinifi(i: number, s: KonumluSoru, c: number | null, goster: boolean) {
  return {
    secili: c === i,
    dogru: goster && i === s.cevap,
    yanlis: goster && c === i && i !== s.cevap,
  }
}
</script>

<template>
  <div class="test" tabindex="-1" @keydown="tus">
    <template v-if="!sorular.length">
      <p class="test-bos">Bu bölüm için henüz soru yok.</p>
    </template>

    <!-- Soru çözme ekranı -->
    <template v-else-if="!bitti && soru">
      <div class="test-ust">
        <span>Soru {{ sira + 1 }} / {{ sorular.length }}</span>
        <span v-if="mod === 'aninda'">Doğru: {{ dogruSayisi }}</span>
        <span v-else>Cevaplanan: {{ cevaplanan }} / {{ sorular.length }}</span>
        <span v-if="mod === 'sinav' && sureSn" class="sure" :class="{ az: kalanSn < 60 }">⏱ {{ sureYazi(kalanSn) }}</span>
      </div>
      <div class="ilerleme"><div :style="{ width: ((sira + 1) / sorular.length) * 100 + '%' }" /></div>

      <p v-if="etiketGoster" class="soru-etiket">{{ etiket(soru) }}</p>
      <p class="soru-metin" v-html="bicimle(soru.soru)" />
      <div class="secenekler" role="group" aria-label="Seçenekler">
        <button
          v-for="(sec_, i) in soru.secenekler"
          :key="i"
          type="button"
          class="secenek"
          :class="secenekSinifi(i, soru, secili, mod === 'aninda' && secili !== null)"
          :aria-pressed="secili === i"
          :disabled="kilitli && secili !== i && i !== soru.cevap"
          @click="sec(i)"
        >
          <span class="harf">{{ HARFLER[i] }}</span><span v-html="bicimle(sec_)" />
        </button>
      </div>

      <div v-if="mod === 'aninda' && secili !== null" class="geri-bildirim" :class="secili === soru.cevap ? 'iyi' : 'kotu'">
        <strong>{{ secili === soru.cevap ? 'Doğru!' : `Yanlış — doğru cevap ${HARFLER[soru.cevap]}.` }}</strong>
        <span v-if="secili !== soru.cevap" class="not"> Tekrar listene eklendi.</span>
        <span v-else-if="cikanlar.has(soru.id)" class="not"> Art arda 2. doğru: tekrar listesinden çıktı ✓</span>
        <span v-else-if="tekrardaMi(soru.id)" class="not"> Tekrar listesinde: bir doğru daha ve çıkıyor.</span>
        <p v-html="bicimle(soru.aciklama)" />
      </div>

      <div class="test-alt">
        <button type="button" class="dugme ikincil" :disabled="sira === 0" @click="geri">← Önceki</button>
        <button v-if="mod === 'sinav'" type="button" class="dugme ikincil" @click="bitir()">Sınavı bitir</button>
        <button
          type="button"
          class="dugme"
          :disabled="mod === 'aninda' && secili === null"
          @click="ileri"
        >
          {{ sira < sorular.length - 1 ? 'Sonraki →' : mod === 'aninda' ? 'Sonucu gör' : 'Son soru' }}
        </button>
      </div>

      <div v-if="mod === 'sinav'" class="palet" aria-label="Soru listesi">
        <button
          v-for="(_, i) in sorular"
          :key="i"
          type="button"
          :class="{ aktif: i === sira, dolu: cevaplar[i] !== null }"
          @click="sira = i"
        >
          {{ i + 1 }}
        </button>
      </div>
    </template>

    <!-- Sonuç ekranı -->
    <template v-else>
      <div class="sonuc">
        <div class="sonuc-puan">{{ yuzde }}<small>/100</small></div>
        <p>
          {{ sorular.length }} sorudan <strong>{{ dogruSayisi }}</strong> doğru<span v-if="mod === 'sinav'">,
          {{ sorular.length - cevaplanan }} boş</span>. Süre: {{ sureYazi(gecen) }}
        </p>
        <p v-if="dogruSayisi < sorular.length" class="not">
          Yanlış ve boş sorular tekrar listene eklendi; art arda 2 kez doğru cevaplayınca listeden çıkarlar.
        </p>
        <div class="test-alt">
          <button type="button" class="dugme" @click="emit('yeniden')">Yeniden başlat</button>
          <a class="dugme ikincil" :href="withBase('/tekrar')">Tekrar listesine git</a>
        </div>
      </div>

      <label class="filtre"><input v-model="sadeceYanlis" type="checkbox" /> Sadece yanlış/boş olanları göster</label>
      <ol class="inceleme">
        <li v-for="x in sonucListesi" :key="x.s.id" :value="x.i + 1">
          <p v-if="etiketGoster || mod === 'sinav'" class="soru-etiket">
            <a :href="uniteLink(x.s)">{{ etiket(x.s) }}</a>
          </p>
          <p class="soru-metin" v-html="bicimle(x.s.soru)" />
          <ul class="secenekler salt">
            <li v-for="(sec_, i) in x.s.secenekler" :key="i" class="secenek" :class="secenekSinifi(i, x.s, x.c, true)">
              <span class="harf">{{ HARFLER[i] }}</span><span v-html="bicimle(sec_)" />
            </li>
          </ul>
          <p v-if="x.c === null" class="not">Boş bırakıldı.</p>
          <p class="aciklama" v-html="bicimle(x.s.aciklama)" />
          <p v-if="x.s.kaynak?.length" class="not kaynak-notu">
            <template v-if="sinavlar(x.s).length">Çıktığı sınav: {{ sinavlar(x.s).join(', ') }}</template>
            <template v-else>Ek soru: çıkmış soru bulunmayan bir konu için kitaptan hazırlandı.</template>
            <span v-if="x.s.guncel === false"> · Bu konu güncel e-kitapta yer almıyor (eski müfredat).</span>
          </p>
        </li>
      </ol>
    </template>
  </div>
</template>
