<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, useId, watch } from 'vue'
import TestOyna from './TestOyna.vue'
import { DERSLER, VIZE_SON_UNITE, dersBul } from '../../dersler'
import { denemeKaydet, durum, yukle } from '../store'
import {
  cikmisVarMi,
  dengeliSec,
  havuzlariYukle,
  karistir,
  uniteSonuVarMi,
  uniteVarMi,
  type KonumluSoru,
  type SoruKaynagi,
} from '../veri'

type Kaynak = SoruKaynagi | 'karisik'
const KAYNAKLAR: Kaynak[] = ['cikmis', 'unite-sonu', 'yz', 'karisik']
const ADETLER = [10, 20, 30, 40, 60, 80, 100]
/** Soru sayısı seçeneği: havuzdaki soruların hepsi */
const TUMU = 0

const uid = useId()
const ayarBaslik = ref<HTMLElement | null>(null)

const ders = ref(DERSLER[0].slug)
const tur = ref<'vize' | 'final'>('vize')
const adet = ref(20)
const sureli = ref(true)
const kaynak = ref<Kaynak>('cikmis')
const eskiDahil = ref(true)
const sorular = ref<KonumluSoru[]>([])
const basladi = ref(false)
const yukleniyor = ref(false)
/** Seçili ders, sınav ve eski konu ayarının havuzları (yüklenene kadar null) */
const havuzlar = shallowRef<Record<SoruKaynagi, KonumluSoru[]> | null>(null)
const hata = ref(false)

const cikmisVar = computed(() => cikmisVarMi(ders.value))
const uniteSonuVar = computed(() => uniteSonuVarMi(ders.value))
/** Derste bulunmayan kaynak seçilemez (ör. e-kitabında ünite sonu sorusu olmayan ders). */
const kaynakVar = (k: Kaynak) =>
  k === 'cikmis' ? cikmisVar.value : k === 'unite-sonu' ? uniteSonuVar.value : true
// Seçili kaynak bu derste yoksa karışığa düşülür.
const etkinKaynak = computed<Kaynak>({
  get: () => (kaynakVar(kaynak.value) ? kaynak.value : 'karisik'),
  set: (k) => (kaynak.value = k),
})
const kaynakAdi: Record<Kaynak, string> = {
  cikmis: 'Çıkmış sorular',
  'unite-sonu': 'Ünite sonu soruları',
  yz: 'Yapay zekâ soruları',
  karisik: 'Karışık',
}
const cikmisDahil = computed(() => cikmisVar.value && (etkinKaynak.value === 'cikmis' || etkinKaynak.value === 'karisik'))

onMounted(() => {
  yukle()
  const q = new URLSearchParams(window.location.search)
  if (q.get('ders') && dersBul(q.get('ders')!)) ders.value = q.get('ders')!
  if (q.get('tur') === 'final') tur.value = 'final'
  watch([ders, tur, eskiDahil], havuzHazirla, { immediate: true })
})

const kapsam = computed(() =>
  Array.from({ length: tur.value === 'vize' ? VIZE_SON_UNITE : 14 }, (_, i) => i + 1),
)
const hazirUniteler = computed(() => kapsam.value.filter((u) => uniteVarMi(ders.value, u)))
const eksik = computed(() => kapsam.value.length - hazirUniteler.value.length)

let yuklemeNo = 0
/** Havuzları yükler; ayar bu sırada yeniden değiştiyse geç gelen eski sonuç yok sayılır. */
async function havuzHazirla() {
  const no = ++yuklemeNo
  hata.value = false
  try {
    const h = await havuzlariYukle(ders.value, tur.value, hazirUniteler.value, eskiDahil.value)
    if (no === yuklemeNo) havuzlar.value = h
  } catch {
    // Bağlantı kopması ya da sitenin yeni sürümü: eski ayarın havuzuyla devam edilmez.
    if (no === yuklemeNo) {
      havuzlar.value = null
      hata.value = true
    }
  }
}

/** Seçili kaynağa giren, boş olmayan havuzlar */
const doluHavuzlar = computed(() => {
  const h = havuzlar.value
  if (!h) return []
  const k = etkinKaynak.value
  return (k === 'karisik' ? (['cikmis', 'unite-sonu', 'yz'] as SoruKaynagi[]) : [k]).map((x) => h[x]).filter((x) => x.length)
})
const havuzAdet = computed(() => doluHavuzlar.value.reduce((t, x) => t + x.length, 0))
/** Havuzdan küçük seçenekler; havuz kadar ya da daha fazlası "Tümü" ile aynı şeydir. */
const adetler = computed(() => ADETLER.filter((n) => (havuzlar.value ? n < havuzAdet.value : n <= 40)))
const seciliAdet = computed<number>({
  get: () => (adetler.value.includes(adet.value) ? adet.value : TUMU),
  set: (n) => (adet.value = n),
})
/** Sınava girecek soru sayısı (havuz yüklenmeden "Tümü" için bilinmez: 0) */
const hedefAdet = computed(() => seciliAdet.value || havuzAdet.value)

async function baslat() {
  yukleniyor.value = true
  // Ayar az önce değiştiyse ya da önceki yükleme başarısızsa havuz burada tazelenir.
  await havuzHazirla()
  yukleniyor.value = false
  if (!havuzAdet.value) return
  const n = hedefAdet.value
  // Dolu kaynaklardan eşit pay; bir kaynak yetmezse eksik kalan diğerlerinden tamamlanır.
  const h = doluHavuzlar.value
  const secilen: KonumluSoru[] = []
  h.forEach((x, i) => {
    secilen.push(...dengeliSec(x, Math.ceil((n - secilen.length) / (h.length - i))))
  })
  if (secilen.length < n) {
    const alinan = new Set(secilen)
    secilen.push(...dengeliSec(h.flat().filter((s) => !alinan.has(s)), n - secilen.length))
  }
  sorular.value = karistir(secilen)
  basladi.value = true
  window.scrollTo({ top: 0 })
}

/** Teste geçince odak TestOyna'da ilk sorunun başlığına gider; dönüşte ayarların başına. */
function ayarlaraDon() {
  basladi.value = false
  nextTick(() => ayarBaslik.value?.focus())
}

function bitti(s: { dogru: number; toplam: number; sureSn: number }) {
  denemeKaydet({ ders: ders.value, tur: tur.value, dogru: s.dogru, toplam: s.toplam, sureSn: s.sureSn, tarih: Date.now() })
}

const gecmis = computed(() => durum.deneme.slice(0, 10))
const tarih = (t: number) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const turAdi = { vize: 'Vize', final: 'Final', tekrar: 'Tekrar' }
</script>

<template>
  <div class="kutu-bilesen">
    <template v-if="!basladi">
      <h2 ref="ayarBaslik" class="sr-only" tabindex="-1">Deneme ayarları</h2>
      <fieldset class="form-satir">
        <legend class="etiket">Ders</legend>
        <div class="secim-grup">
          <label v-for="d in DERSLER" :key="d.slug" class="cip" :class="{ aktif: ders === d.slug }">
            <input v-model="ders" class="cip-girdi" type="radio" :name="`${uid}-ders`" :value="d.slug" />
            {{ d.kisa }}<span v-if="d.ad !== d.kisa" class="sr-only"> ({{ d.ad }})</span>
          </label>
        </div>
      </fieldset>
      <fieldset class="form-satir">
        <legend class="etiket">Sınav</legend>
        <div class="secim-grup">
          <label class="cip" :class="{ aktif: tur === 'vize' }">
            <input v-model="tur" class="cip-girdi" type="radio" :name="`${uid}-tur`" value="vize" />
            <span aria-hidden="true">Vize (Ünite 1–{{ VIZE_SON_UNITE }})</span>
            <span class="sr-only">Vize, ünite 1 ile {{ VIZE_SON_UNITE }} arası</span>
          </label>
          <label class="cip" :class="{ aktif: tur === 'final' }">
            <input v-model="tur" class="cip-girdi" type="radio" :name="`${uid}-tur`" value="final" />
            <span aria-hidden="true">Final (Ünite 1–14)</span>
            <span class="sr-only">Final, ünite 1 ile 14 arası</span>
          </label>
        </div>
      </fieldset>
      <fieldset class="form-satir">
        <legend class="etiket">Soru sayısı</legend>
        <div class="secim-grup">
          <label v-for="n in adetler" :key="n" class="cip" :class="{ aktif: seciliAdet === n }">
            <input v-model="seciliAdet" class="cip-girdi" type="radio" :name="`${uid}-adet`" :value="n" />
            {{ n }}<span class="sr-only"> soru</span>
          </label>
          <label class="cip" :class="{ aktif: seciliAdet === TUMU }">
            <input v-model="seciliAdet" class="cip-girdi" type="radio" :name="`${uid}-adet`" :value="TUMU" />
            Tümü<template v-if="havuzlar"> ({{ havuzAdet }}<span class="sr-only"> soru</span>)</template>
          </label>
        </div>
      </fieldset>
      <fieldset class="form-satir">
        <legend class="etiket">Soru kaynağı</legend>
        <div class="secim-grup">
          <label
            v-for="k in KAYNAKLAR"
            :key="k"
            class="cip"
            :class="{ aktif: etkinKaynak === k, pasif: !kaynakVar(k) }"
          >
            <input
              v-model="etkinKaynak"
              class="cip-girdi"
              type="radio"
              :name="`${uid}-kaynak`"
              :value="k"
              :disabled="!kaynakVar(k)"
            />
            {{ kaynakAdi[k] }}<span v-if="!kaynakVar(k)"> (bu derste yok)</span>
          </label>
        </div>
      </fieldset>
      <label class="form-satir satir-ici"><input v-model="sureli" type="checkbox" /> <span>Süreli (soru başına 1 dakika<template v-if="hedefAdet">: {{ hedefAdet }}<span aria-hidden="true"> dk</span><span class="sr-only"> dakika</span></template>)</span></label>
      <label v-if="cikmisDahil" class="form-satir satir-ici">
        <input v-model="eskiDahil" type="checkbox" /> Güncel e-kitapta artık yer almayan eski konulardaki çıkmış soruları da kat
      </label>

      <p v-if="eksik && etkinKaynak !== 'cikmis'" class="not uyari">
        Bu kapsamdaki {{ eksik }} ünite henüz hazırlanıyor; ünite soruları yalnızca hazır ünitelerden gelir.
      </p>
      <ul class="not kaynak-aciklama">
        <li>
          <strong>Çıkmış sorular:</strong> Önceki yılların AUZEF sınav sorularıdır.
        </li>
        <li>
          <strong>Ünite sonu soruları:</strong> E-kitabın ünite sonundaki sorulardır<template
            v-if="!uniteSonuVar"
          > (bu dersin e-kitabında ünite sonu sorusu yok)</template>.
        </li>
        <li>
          <strong>Yapay zekâ soruları:</strong> Ünite metinlerinden yapay zekâ ile hazırlanmıştır; çıkmış soru
          bulunmayan konular için eklenen sorular da bu gruptadır.
        </li>
        <li><strong>Karışık:</strong> Mevcut kaynaklardan eşit sayıda soru; bir kaynağın soruları yetmezse kalanı diğerlerinden gelir.</li>
      </ul>
      <p class="not">
        Sorular kapsamdaki ünitelerden dengeli seçilir. Sınav bitene kadar doğru cevap gösterilmez; yanlış ve boş
        bıraktıkların tekrar listene eklenir.
      </p>
      <button
        type="button"
        class="dugme buyuk"
        :disabled="yukleniyor"
        @click="baslat"
      >
        {{ yukleniyor ? 'Hazırlanıyor…' : 'Denemeyi başlat' }}
      </button>
      <p v-if="hata" class="not uyari" role="alert">
        Sorular yüklenemedi. İnternet bağlantını denetleyip sayfayı yenile.
      </p>
      <p v-else-if="havuzlar && !havuzAdet" class="not uyari" role="alert">
        Bu seçimde soru bulunamadı; başka bir soru kaynağı ya da sınav türü seç.
      </p>

      <template v-if="gecmis.length">
        <h2 class="bilesen-h2">Son denemelerin</h2>
        <table class="tablo">
          <thead><tr><th scope="col">Tarih</th><th scope="col">Ders</th><th scope="col">Tür</th><th scope="col">Puan</th></tr></thead>
          <tbody>
            <tr v-for="g in gecmis" :key="g.tarih">
              <td>{{ tarih(g.tarih) }}</td>
              <td>{{ dersBul(g.ders)?.kisa ?? 'Karışık' }}</td>
              <td>{{ turAdi[g.tur] }}</td>
              <td>{{ Math.round((g.dogru / g.toplam) * 100) }} ({{ g.dogru }}/{{ g.toplam }})</td>
            </tr>
          </tbody>
        </table>
      </template>
    </template>

    <template v-else>
      <p class="not">
        <strong>{{ dersBul(ders)?.ad }}</strong> · {{ turAdi[tur] }} denemesi ·
        {{ kaynakAdi[etkinKaynak].toLocaleLowerCase('tr') }} · {{ sorular.length }} soru
        · <button type="button" class="metin-dugme" @click="ayarlaraDon">Ayarlara dön</button>
      </p>
      <TestOyna
        :sorular="sorular"
        mod="sinav"
        :sure-sn="sureli ? sorular.length * 60 : 0"
        etiket-goster
        :baslik-duzeyi="2"
        oto-odak
        @bitti="bitti"
        @yeniden="baslat"
      />
    </template>
  </div>
</template>

<style scoped>
/* fieldset/legend tarayıcı varsayılanları sıfırlanır: görünüm eski etiket+düğme satırıyla aynı. */
fieldset.form-satir {
  border: 0;
  padding: 0;
  min-width: 0;
}
legend.etiket {
  padding: 0;
}
/* Radyo düğmesi görünmez; seçim çipi onun görsel karşılığı ve odak halkasını taşır. */
label.cip {
  position: relative;
  display: inline-block;
  user-select: none;
}
/* Girdi çipin tamamını kaplar ama görünmez: dokunmatik ekran okuyucuda çipe dokunmak radyoyu bulur. */
.cip-girdi {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
label.cip.pasif {
  opacity: 1;
  color: var(--vp-c-text-2);
  border-style: dashed;
}
label.cip.pasif .cip-girdi {
  cursor: not-allowed;
}
.kaynak-aciklama {
  padding-left: 1.2rem;
}
.kaynak-aciklama li + li {
  margin-top: 0.15rem;
}
label.cip:has(> input:focus-visible) {
  outline: 3px solid var(--hit-odak);
  outline-offset: 2px;
}
</style>
