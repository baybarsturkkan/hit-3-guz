<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { withBase } from 'vitepress'
import { cevapKaydet, durum, yukle } from '../store'
import { HARFLER, KAYNAK_ADI, bicimle, soruBicimle, soruKaynagi, uniteVarMi, type KonumluSoru } from '../veri'
import { dersBul, iki } from '../../dersler'

const props = withDefaults(
  defineProps<{
    sorular: KonumluSoru[]
    /** aninda: her cevaptan sonra doğru/yanlış gösterilir · sinav: sonuçlar en sonda */
    mod?: 'aninda' | 'sinav'
    sureSn?: number
    etiketGoster?: boolean
    /** Bileşen içi başlıkların düzeyi (sayfadaki üst başlığa göre). */
    baslikDuzeyi?: 2 | 3 | 4
    /** Bileşen görünür olduğunda odak ilk sorunun başlığına taşınsın mı (ör. "Başlat" düğmesinden sonra). */
    otoOdak?: boolean
  }>(),
  { mod: 'aninda', sureSn: 0, etiketGoster: false, baslikDuzeyi: 3, otoOdak: false },
)
const emit = defineEmits<{
  bitti: [sonuc: { dogru: number; toplam: number; sureSn: number }]
  yeniden: []
}>()

const uid = useId()
const hBaslik = computed(() => `h${props.baslikDuzeyi}`)
const hAlt = computed(() => `h${Math.min(6, props.baslikDuzeyi + 1)}`)

const sira = ref(0)
const cevaplar = ref<(number | null)[]>([])
const bitti = ref(false)
const sadeceYanlis = ref(false)
const gecen = ref(0)
/** Bu test sırasında art arda 2. doğruyu alıp tekrar listesinden çıkan sorular */
const cikanlar = ref(new Set<string>())
let zamanlayici: ReturnType<typeof setInterval> | undefined
let baslangic = 0
/** Soru geçiş animasyonunun yönü */
const yon = ref<'ileri' | 'geri'>('ileri')

// ---- Odak ve ekran okuyucu duyuruları ----
const kok = ref<HTMLElement | null>(null)
const soruBaslik = ref<HTMLElement | null>(null)
const sonucBaslik = ref<HTMLElement | null>(null)
/** Kalıcı, boş başlayan aria-live bölgesinin içeriği. */
const duyuru = ref('')
let duyuruSayac = 0

/** Metni live bölgeye bir kez yazar: önce boşaltır, sonra yazar (aynı metin de yeniden okunur). */
function duyur(metin: string) {
  const no = ++duyuruSayac
  duyuru.value = ''
  setTimeout(() => {
    if (no === duyuruSayac) duyuru.value = metin
  }, 60)
}
function duyuruTemizle() {
  duyuruSayac++
  duyuru.value = ''
}
function odakla(hedef: typeof soruBaslik) {
  nextTick(() => hedef.value?.focus())
}
/** Odak bu bileşenin içinde mi (ya da kayboldu mu)? Dışarıdaki bir kontrolden odak çalınmaz. */
function odakBizde() {
  if (typeof document === 'undefined') return false
  const a = document.activeElement
  return !a || a === document.body || !!kok.value?.contains(a)
}
/** bicimle() biçimini düz metne çevirir (duyurular için). */
const duz = (m: string) =>
  m
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\s*\n+\s*/g, ' ')
    .trim()
const cumle = (m: string) => {
  const t = duz(m)
  return /[.!?…:]$/.test(t) ? t : `${t}.`
}

function baslat() {
  const odakIcerde = odakBizde()
  sira.value = 0
  cevaplar.value = props.sorular.map(() => null)
  bitti.value = false
  sadeceYanlis.value = false
  cikanlar.value = new Set()
  gecen.value = 0
  duyuruTemizle()
  baslangic = Date.now()
  clearInterval(zamanlayici)
  zamanlayici = setInterval(sureIsle, 1000)
  return odakIcerde
}

/**
 * Süre tik sayısından değil saatten hesaplanır: arka plandaki sekmede ya da kilitli telefonda
 * tarayıcı zamanlayıcıyı yavaşlatır, bu yüzden tikler (ve tam 5 dk / 1 dk anı) atlanabilir.
 */
function sureIsle() {
  if (bitti.value) return
  const onceki = gecen.value
  const simdi = Math.max(onceki, Math.floor((Date.now() - baslangic) / 1000))
  gecen.value = props.sureSn ? Math.min(simdi, props.sureSn) : simdi
  if (!props.sureSn) return
  const kalan = props.sureSn - gecen.value
  const gecildi = (esik: number) => props.sureSn - onceki > esik && kalan <= esik
  if (kalan <= 0) bitir(true)
  else if (gecildi(60)) duyur('Sınavın bitmesine 1 dakika kaldı.')
  else if (gecildi(300)) duyur('Sınavın bitmesine 5 dakika kaldı.')
}

onMounted(() => {
  yukle()
  baslat()
  if (props.otoOdak) odakla(soruBaslik)
})
onBeforeUnmount(() => clearInterval(zamanlayici))
watch(
  () => props.sorular,
  () => {
    if (baslat()) odakla(soruBaslik)
  },
)

const soru = computed(() => props.sorular[sira.value])
const secili = computed(() => cevaplar.value[sira.value] ?? null)
const kilitli = computed(() => bitti.value || (props.mod === 'aninda' && secili.value !== null))
const dogruSayisi = computed(() => props.sorular.filter((s, i) => cevaplar.value[i] === s.cevap).length)
const cevaplanan = computed(() => cevaplar.value.filter((c) => c !== null).length)
const kalanSn = computed(() => Math.max(0, props.sureSn - gecen.value))
const yuzde = computed(() => (props.sorular.length ? Math.round((dogruSayisi.value / props.sorular.length) * 100) : 0))

function sec(i: number) {
  // Kilitli şıklar aria-disabled: odaklanabilir ve okunur, ama tıklama yok sayılır.
  if (kilitli.value) return
  cevaplar.value[sira.value] = i
  if (props.mod === 'aninda') {
    const s = soru.value
    const id = s.id
    const listedeydi = !!durum.tekrar[id]
    const dogru = i === s.cevap
    cevapKaydet(id, dogru)
    if (listedeydi && !durum.tekrar[id]) cikanlar.value.add(id)
    let not = ''
    if (!dogru) not = ' Soru tekrar listene eklendi.'
    else if (cikanlar.value.has(id)) not = ' Art arda ikinci doğru: soru tekrar listesinden çıktı.'
    else if (durum.tekrar[id]) not = ' Soru tekrar listende; bir doğru daha ve çıkıyor.'
    const bas = dogru
      ? 'Doğru.'
      : `Yanlış. Doğru cevap ${HARFLER[s.cevap]} şıkkı: ${cumle(s.secenekler[s.cevap])}`
    duyur(`${bas} ${cumle(s.aciklama)}${not}`)
  }
}

function soruyaGit(i: number) {
  if (i < 0 || i >= props.sorular.length) return
  duyuruTemizle()
  yon.value = i < sira.value ? 'geri' : 'ileri'
  sira.value = i
  odakla(soruBaslik)
}
function ileri() {
  // Anında modda cevapsız soru atlanamaz ("Sonraki" düğmesi de kilitli); ok tuşu bu kilidi delmesin.
  if (props.mod === 'aninda' && secili.value === null) return
  if (sira.value < props.sorular.length - 1) soruyaGit(sira.value + 1)
  else if (props.mod === 'aninda') bitir()
  else duyur('Bu son soru. Sınavı bitirmek için "Sınavı bitir" düğmesini kullan.')
}
function geri() {
  if (sira.value > 0) soruyaGit(sira.value - 1)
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
  const toplam = props.sorular.length
  const bosKismi = props.mod === 'sinav' ? `, ${toplam - cevaplanan.value} boş` : ''
  duyur(
    `${sureDoldu ? 'Süre doldu. ' : ''}Test bitti. ${toplam} sorudan ${dogruSayisi.value} doğru${bosKismi}. ` +
      `Puan: 100 üzerinden ${yuzde.value}.`,
  )
  odakla(sonucBaslik)
}

function tus(e: KeyboardEvent) {
  if (bitti.value || !soru.value) return
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const hedef = e.target as HTMLElement | null
  if (hedef && ['INPUT', 'TEXTAREA', 'SELECT'].includes(hedef.tagName)) return
  // Odaklı düğme/bağlantıda Enter ve Space tarayıcının kendi işi: çift tetiklemeyi önle.
  const etkilesimli = !!hedef?.closest?.('button, a, label, summary, [role="button"]')
  if ((e.key === 'Enter' || e.key === ' ') && etkilesimli) return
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
    KAYNAK_ADI[soruKaynagi(s)],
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
watch(sadeceYanlis, () => {
  if (bitti.value) duyur(`${sonucListesi.value.length} soru gösteriliyor.`)
})

function secenekSinifi(i: number, s: KonumluSoru, c: number | null, goster: boolean) {
  return {
    secili: c === i,
    dogru: goster && i === s.cevap,
    yanlis: goster && c === i && i !== s.cevap,
  }
}
/** Şıkkın durumu: renge ek olarak görünür etiket ve ekran okuyucu metni. */
function secenekDurumu(i: number, s: KonumluSoru, c: number | null, goster: boolean) {
  if (!goster) return null
  if (i === s.cevap) return { sinif: 'iyi', isaret: '✓', metin: 'Doğru cevap', ek: c === i ? ', senin cevabın' : '' }
  if (c === i) return { sinif: 'kotu', isaret: '✗', metin: 'Senin cevabın', ek: ', yanlış' }
  return null
}
function sonucDurumu(c: number | null, s: KonumluSoru) {
  if (c === null) return { sinif: 'notr', metin: 'Boş' }
  return c === s.cevap ? { sinif: 'iyi', metin: 'Doğru' } : { sinif: 'kotu', metin: 'Yanlış' }
}
</script>

<template>
  <div ref="kok" class="test" tabindex="-1" @keydown="tus">
    <!-- Kalıcı duyuru bölgesi: boş başlar, yalnız olaylarda (cevap, süre uyarısı, sonuç) dolar. -->
    <div class="sr-only" aria-live="polite" aria-atomic="true">{{ duyuru }}</div>

    <template v-if="!sorular.length">
      <p class="test-bos">Bu bölüm için henüz soru yok.</p>
    </template>

    <!-- Soru çözme ekranı -->
    <template v-else-if="!bitti && soru">
      <div class="test-ust">
        <component :is="hBaslik" :id="`${uid}-konum`" ref="soruBaslik" class="test-baslik" tabindex="-1" :aria-describedby="`${uid}-kok`">
          <span aria-hidden="true">Soru {{ sira + 1 }} / {{ sorular.length }}</span>
          <span class="sr-only">Soru {{ sira + 1 }}, toplam {{ sorular.length }}</span>
        </component>
        <span v-if="mod === 'aninda'">Doğru: {{ dogruSayisi }}</span>
        <span v-else>Cevaplanan: {{ cevaplanan }} / {{ sorular.length }}</span>
        <span v-if="mod === 'sinav' && sureSn" class="sure" :class="{ az: kalanSn < 60 }">
          <span aria-hidden="true">⏱ </span><span class="sr-only">Kalan süre: </span>{{ sureYazi(kalanSn) }}
        </span>
      </div>
      <div class="ilerleme" aria-hidden="true"><div :style="{ width: ((sira + 1) / sorular.length) * 100 + '%' }" /></div>

      <!-- key: soru değişince blok yeniden kurulur, giriş animasyonu oynar ve önceki şıkkın rengi taşınmaz. -->
      <div :key="`${sira}-${soru.id}`" class="soru-blok" :class="yon">
      <p v-if="etiketGoster" class="soru-etiket">{{ etiket(soru) }}</p>
      <p :id="`${uid}-kok`" class="soru-metin" v-html="soruBicimle(soru.soru)" />
      <div class="secenekler" role="group" :aria-labelledby="`${uid}-konum ${uid}-kok`">
        <button
          v-for="(sec_, i) in soru.secenekler"
          :key="i"
          type="button"
          class="secenek"
          :class="[
            secenekSinifi(i, soru, secili, mod === 'aninda' && secili !== null),
            { pasif: kilitli && secili !== i && i !== soru.cevap },
          ]"
          :aria-pressed="secili === i ? 'true' : 'false'"
          :aria-disabled="kilitli ? 'true' : undefined"
          @click="sec(i)"
        >
          <span class="harf" aria-hidden="true">{{ HARFLER[i] }}</span>
          <span class="secenek-metin">
            <span class="sr-only">{{ HARFLER[i] }} şıkkı: </span><span v-html="bicimle(sec_)" />
            <template v-for="d in [secenekDurumu(i, soru, secili, mod === 'aninda' && secili !== null)]" :key="'d' + i">
              <span v-if="d" class="durum-etiketi" :class="d.sinif">
                <span class="sr-only">. </span><span aria-hidden="true">{{ d.isaret }}</span> {{ d.metin }}<span
                  v-if="d.ek"
                  class="sr-only"
                  >{{ d.ek }}</span
                >
              </span>
            </template>
          </span>
        </button>
      </div>

      <div v-if="mod === 'aninda' && secili !== null" class="acilan"><div class="acilan-ic">
      <div class="geri-bildirim" :class="secili === soru.cevap ? 'iyi' : 'kotu'">
        <strong>{{ secili === soru.cevap ? 'Doğru!' : `Yanlış — doğru cevap ${HARFLER[soru.cevap]}.` }}</strong>
        <span v-if="secili !== soru.cevap" class="not"> Tekrar listene eklendi.</span>
        <span v-else-if="cikanlar.has(soru.id)" class="not"> Art arda 2. doğru: tekrar listesinden çıktı <span aria-hidden="true">✓</span></span>
        <span v-else-if="tekrardaMi(soru.id)" class="not"> Tekrar listesinde: bir doğru daha ve çıkıyor.</span>
        <p v-html="bicimle(soru.aciklama)" />
      </div>
      </div></div>
      </div>

      <div class="test-alt">
        <button type="button" class="dugme ikincil" :disabled="sira === 0" @click="geri">
          <span aria-hidden="true">← </span>Önceki<span class="sr-only"> soru</span>
        </button>
        <button v-if="mod === 'sinav'" type="button" class="dugme ikincil" @click="bitir()">Sınavı bitir</button>
        <button
          type="button"
          class="dugme"
          :disabled="mod === 'aninda' && secili === null"
          @click="ileri"
        >
          <template v-if="sira < sorular.length - 1">Sonraki<span class="sr-only"> soru</span><span aria-hidden="true"> →</span></template>
          <template v-else>{{ mod === 'aninda' ? 'Sonucu gör' : 'Son soru' }}</template>
        </button>
      </div>

      <div v-if="mod === 'sinav'" class="palet" role="group" aria-label="Soru listesi">
        <button
          v-for="(_, i) in sorular"
          :key="i"
          type="button"
          :class="{ aktif: i === sira, dolu: cevaplar[i] !== null }"
          :aria-label="`Soru ${i + 1}, ${cevaplar[i] !== null ? 'cevaplandı' : 'boş'}`"
          :aria-current="i === sira ? 'true' : undefined"
          @click="soruyaGit(i)"
        >
          {{ i + 1 }}
        </button>
      </div>
    </template>

    <!-- Sonuç ekranı -->
    <template v-else>
      <div class="sonuc">
        <component :is="hBaslik" ref="sonucBaslik" class="test-baslik" tabindex="-1">Sonuç</component>
        <div class="sonuc-puan">{{ yuzde }}<small><span aria-hidden="true">/100</span><span class="sr-only"> puan, 100 üzerinden</span></small></div>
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

      <component :is="hBaslik" class="sr-only">Cevapların</component>
      <label class="filtre"><input v-model="sadeceYanlis" type="checkbox" /> Sadece yanlış/boş olanları göster</label>
      <p v-if="!sonucListesi.length" class="not">Yanlış ya da boş soru yok.</p>
      <ol v-else class="inceleme" role="list">
        <li v-for="x in sonucListesi" :key="x.s.id" :value="x.i + 1">
          <p v-if="etiketGoster || mod === 'sinav'" class="soru-etiket">
            <a :href="uniteLink(x.s)">{{ etiket(x.s) }}</a>
          </p>
          <component :is="hAlt" class="inceleme-baslik soru-metin">
            <span class="sr-only">Soru {{ x.i + 1 }}: </span><span v-html="soruBicimle(x.s.soru)" />
            <template v-for="d in [sonucDurumu(x.c, x.s)]" :key="'s' + x.i">
              <span class="durum-etiketi" :class="d.sinif"><span class="sr-only">. </span>{{ d.metin }}</span>
            </template>
          </component>
          <ul class="secenekler salt" role="list">
            <li v-for="(sec_, i) in x.s.secenekler" :key="i" class="secenek" :class="secenekSinifi(i, x.s, x.c, true)">
              <span class="harf" aria-hidden="true">{{ HARFLER[i] }}</span>
              <span class="secenek-metin">
                <span class="sr-only">{{ HARFLER[i] }} şıkkı: </span><span v-html="bicimle(sec_)" />
                <template v-for="d in [secenekDurumu(i, x.s, x.c, true)]" :key="'d' + i">
                  <span v-if="d" class="durum-etiketi" :class="d.sinif">
                    <span class="sr-only">. </span><span aria-hidden="true">{{ d.isaret }}</span> {{ d.metin }}<span
                      v-if="d.ek"
                      class="sr-only"
                      >{{ d.ek }}</span
                    >
                  </span>
                </template>
              </span>
            </li>
          </ul>
          <p v-if="x.c === null" class="not">Boş bırakıldı.</p>
          <p class="aciklama"><span class="sr-only">Açıklama: </span><span v-html="bicimle(x.s.aciklama)" /></p>
          <p v-if="x.s.kaynak?.length" class="not kaynak-notu">
            <template v-if="sinavlar(x.s).length">Çıktığı sınav: {{ sinavlar(x.s).join(', ') }}</template>
            <template v-else>Çıkmış soru bulunmayan bir konu için kitaptan yapay zekâ ile hazırlandı.</template>
            <span v-if="x.s.guncel === false"> · Bu konu güncel e-kitapta yer almıyor (eski müfredat).</span>
          </p>
        </li>
      </ol>
    </template>
  </div>
</template>

<style scoped>
/* Soru numarası başlığı üst satırdaki diğer bilgilerle aynı hizada kalır. */
.test-ust .test-baslik {
  display: inline;
}
/* İnceleme başlığı soru metninin görünümünü korur; üst boşluk liste ögesinden gelir. */
.vp-doc .inceleme .inceleme-baslik.soru-metin {
  font-size: 1.02rem;
  font-weight: 600;
  margin: 0.6rem 0 0.8rem;
}
</style>
