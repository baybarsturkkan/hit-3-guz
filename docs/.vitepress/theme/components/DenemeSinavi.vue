<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useId } from 'vue'
import TestOyna from './TestOyna.vue'
import { DERSLER, VIZE_SON_UNITE, dersBul } from '../../dersler'
import { denemeKaydet, durum, yukle } from '../store'
import { cikmisVarMi, cikmisYukle, dengeliSec, karistir, sorulariYukle, uniteVarMi, type KonumluSoru } from '../veri'

type Kaynak = 'cikmis' | 'unite' | 'karisik'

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
const havuz = ref(0)

const cikmisVar = computed(() => cikmisVarMi(ders.value))
// Çıkmış havuzu olmayan derste kaynak seçimi gösterilmez; yalnızca ünite soruları kullanılır.
const etkinKaynak = computed<Kaynak>(() => (cikmisVar.value ? kaynak.value : 'unite'))
const kaynakAdi: Record<Kaynak, string> = {
  cikmis: 'Çıkmış sorular',
  unite: 'Ünite soruları',
  karisik: 'Karışık',
}

onMounted(() => {
  yukle()
  const q = new URLSearchParams(window.location.search)
  if (q.get('ders') && dersBul(q.get('ders')!)) ders.value = q.get('ders')!
  if (q.get('tur') === 'final') tur.value = 'final'
})

const kapsam = computed(() =>
  Array.from({ length: tur.value === 'vize' ? VIZE_SON_UNITE : 14 }, (_, i) => i + 1),
)
const hazirUniteler = computed(() => kapsam.value.filter((u) => uniteVarMi(ders.value, u)))
const eksik = computed(() => kapsam.value.length - hazirUniteler.value.length)

async function baslat() {
  yukleniyor.value = true
  const k = etkinKaynak.value
  const [cikmis, unite] = await Promise.all([
    k === 'unite' ? [] : cikmisYukle(ders.value, tur.value, eskiDahil.value),
    k === 'cikmis' ? [] : sorulariYukle(ders.value, hazirUniteler.value),
  ])
  havuz.value = cikmis.length + unite.length
  if (k === 'karisik') {
    // Yarı yarıya: çıkmışlardan ve ünite sorularından dengeli seçim
    const yari = Math.ceil(adet.value / 2)
    const a = dengeliSec(cikmis, yari)
    sorular.value = karistir([...a, ...dengeliSec(unite, adet.value - a.length)])
  } else {
    sorular.value = dengeliSec(k === 'cikmis' ? cikmis : unite, adet.value)
  }
  yukleniyor.value = false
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
          <label v-for="n in [10, 20, 30, 40]" :key="n" class="cip" :class="{ aktif: adet === n }">
            <input v-model.number="adet" class="cip-girdi" type="radio" :name="`${uid}-adet`" :value="n" />
            {{ n }}<span class="sr-only"> soru</span>
          </label>
        </div>
      </fieldset>
      <fieldset v-if="cikmisVar" class="form-satir">
        <legend class="etiket">Soru kaynağı</legend>
        <div class="secim-grup">
          <label
            v-for="k in (['cikmis', 'unite', 'karisik'] as Kaynak[])"
            :key="k"
            class="cip"
            :class="{ aktif: kaynak === k }"
          >
            <input v-model="kaynak" class="cip-girdi" type="radio" :name="`${uid}-kaynak`" :value="k" />
            {{ kaynakAdi[k] }}
          </label>
        </div>
      </fieldset>
      <label class="form-satir satir-ici"><input v-model="sureli" type="checkbox" /> Süreli (soru başına 1 dakika: {{ adet }}<span aria-hidden="true"> dk</span><span class="sr-only"> dakika</span>)</label>
      <label v-if="cikmisVar && etkinKaynak !== 'unite'" class="form-satir satir-ici">
        <input v-model="eskiDahil" type="checkbox" /> Güncel e-kitapta artık yer almayan eski konulardaki çıkmış soruları da kat
      </label>

      <p v-if="eksik && etkinKaynak !== 'cikmis'" class="not uyari">
        Bu kapsamdaki {{ eksik }} ünite henüz hazırlanıyor; ünite soruları yalnızca hazır ünitelerden gelir.
      </p>
      <p v-if="etkinKaynak !== 'unite'" class="not">
        <strong>Çıkmış sorular:</strong> Önceki yılların AUZEF sınav sorularından, aynı bilgiyi sınayacak biçimde yeniden
        yazılmıştır; kitaptaki eksik konular için ek sorular eklenmiştir.
      </p>
      <p class="not">
        Sorular kapsamdaki ünitelerden dengeli seçilir. Sınav bitene kadar doğru cevap gösterilmez; yanlış ve boş
        bıraktıkların tekrar listene eklenir.
      </p>
      <button
        type="button"
        class="dugme buyuk"
        :disabled="(etkinKaynak === 'unite' && !hazirUniteler.length) || yukleniyor"
        @click="baslat"
      >
        {{ yukleniyor ? 'Hazırlanıyor…' : 'Denemeyi başlat' }}
      </button>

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
        <span v-if="sorular.length < adet">(havuzda {{ havuz }} soru vardı)</span>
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
label.cip:has(> input:focus-visible) {
  outline: 3px solid var(--hit-odak);
  outline-offset: 2px;
}
</style>
