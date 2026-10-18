<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import TestOyna from './TestOyna.vue'
import { DERSLER, VIZE_SON_UNITE, dersBul } from '../../dersler'
import { denemeKaydet, durum, yukle } from '../store'
import { cikmisVarMi, cikmisYukle, dengeliSec, karistir, sorulariYukle, uniteVarMi, type KonumluSoru } from '../veri'

type Kaynak = 'cikmis' | 'unite' | 'karisik'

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
      <div class="form-satir">
        <span class="etiket">Ders</span>
        <div class="secim-grup">
          <button
            v-for="d in DERSLER"
            :key="d.slug"
            type="button"
            class="cip"
            :class="{ aktif: ders === d.slug }"
            @click="ders = d.slug"
          >
            {{ d.kisa }}
          </button>
        </div>
      </div>
      <div class="form-satir">
        <span class="etiket">Sınav</span>
        <div class="secim-grup">
          <button type="button" class="cip" :class="{ aktif: tur === 'vize' }" @click="tur = 'vize'">
            Vize (Ünite 1–{{ VIZE_SON_UNITE }})
          </button>
          <button type="button" class="cip" :class="{ aktif: tur === 'final' }" @click="tur = 'final'">
            Final (Ünite 1–14)
          </button>
        </div>
      </div>
      <div class="form-satir">
        <span class="etiket">Soru sayısı</span>
        <div class="secim-grup">
          <button v-for="n in [10, 20, 30, 40]" :key="n" type="button" class="cip" :class="{ aktif: adet === n }" @click="adet = n">
            {{ n }}
          </button>
        </div>
      </div>
      <div v-if="cikmisVar" class="form-satir">
        <span class="etiket">Soru kaynağı</span>
        <div class="secim-grup">
          <button
            v-for="k in (['cikmis', 'unite', 'karisik'] as Kaynak[])"
            :key="k"
            type="button"
            class="cip"
            :class="{ aktif: kaynak === k }"
            @click="kaynak = k"
          >
            {{ kaynakAdi[k] }}
          </button>
        </div>
      </div>
      <label class="form-satir satir-ici"><input v-model="sureli" type="checkbox" /> Süreli (soru başına 1 dakika: {{ adet }} dk)</label>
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
        <h3>Son denemelerin</h3>
        <table class="tablo">
          <thead><tr><th>Tarih</th><th>Ders</th><th>Tür</th><th>Puan</th></tr></thead>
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
        · <a href="#" @click.prevent="basladi = false">Ayarlara dön</a>
      </p>
      <TestOyna
        :sorular="sorular"
        mod="sinav"
        :sure-sn="sureli ? sorular.length * 60 : 0"
        etiket-goster
        @bitti="bitti"
        @yeniden="baslat"
      />
    </template>
  </div>
</template>
