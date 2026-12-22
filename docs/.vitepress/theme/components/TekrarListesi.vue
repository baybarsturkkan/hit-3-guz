<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import TestOyna from './TestOyna.vue'
import { DERSLER, dersBul, iki } from '../../dersler'
import { TEKRAR_CIKIS_SERISI, denemeKaydet, durum, tekrarTemizle, tekrardanCikar, yukle } from '../store'
import { KAYNAK_ADI, idIleSorular, karistir, soruBicimle, soruKaynagi, uniteVarMi, type KonumluSoru } from '../veri'

const sorular = ref<KonumluSoru[]>([])
const yukleniyor = ref(true)
const test = ref<KonumluSoru[] | null>(null)
const testDers = ref<string | null>(null)
const acik = ref<Record<string, boolean>>({})
const sinir = ref(20)
/** Listeye dönüşte / temizlemeden sonra odak buraya (liste başlığı ya da boş durum metni). */
const listeBaslik = ref<HTMLElement | null>(null)
const bosBaslik = ref<HTMLElement | null>(null)
function listeyeOdakla() {
  nextTick(() => (listeBaslik.value ?? bosBaslik.value)?.focus())
}

async function listeyiYukle() {
  const idler = Object.keys(durum.tekrar)
  const bulunan = await idIleSorular(idler)
  const varOlan = new Set(bulunan.map((s) => s.id))
  tekrardanCikar(idler.filter((id) => !varOlan.has(id)))
  sorular.value = bulunan
  yukleniyor.value = false
}

onMounted(() => {
  yukle()
  listeyiYukle()
})
// Liste test sırasında değişir; test bitince görünümü tazele.
watch(test, (t, onceki) => {
  if (!t) {
    listeyiYukle()
    if (onceki) listeyeOdakla()
  }
})

const listedekiler = computed(() => sorular.value.filter((s) => durum.tekrar[s.id]))
const dersBazinda = computed(() =>
  DERSLER.map((d) => ({ d, sorular: listedekiler.value.filter((s) => s.ders === d.slug) })).filter((x) => x.sorular.length),
)

function testBaslat(slug: string | null) {
  const havuz = listedekiler.value.filter((s) => !slug || s.ders === slug)
  testDers.value = slug
  test.value = karistir(havuz).slice(0, sinir.value || havuz.length)
  window.scrollTo({ top: 0 })
}

function bitti(s: { dogru: number; toplam: number; sureSn: number }) {
  denemeKaydet({ ders: testDers.value ?? 'karisik', tur: 'tekrar', dogru: s.dogru, toplam: s.toplam, sureSn: s.sureSn, tarih: Date.now() })
}

function temizle(slug: string) {
  if (window.confirm(`${dersBul(slug)?.ad} tekrar listesi silinsin mi?`)) {
    tekrarTemizle(slug)
    listeyeOdakla()
  }
}

const uniteLink = (s: KonumluSoru) =>
  withBase(s.unite && uniteVarMi(s.ders, s.unite) ? `/${s.ders}/${iki(s.unite)}` : `/${s.ders}/`)
/** En fazla N soru sınırıyla teste girecek soru sayısı */
const testAdet = (n: number) => (sinir.value ? Math.min(sinir.value, n) : n)
const yerAdi = (s: KonumluSoru) => [s.unite ? `Ünite ${s.unite}` : '', KAYNAK_ADI[soruKaynagi(s)]].filter(Boolean).join(' · ')
</script>

<template>
  <div class="kutu-bilesen">
    <p v-if="yukleniyor" class="not bekleme">Liste yükleniyor…</p>

    <template v-else-if="test">
      <p class="not">
        <strong>{{ testDers ? dersBul(testDers)?.ad : 'Karışık' }}</strong> tekrar testi · {{ test.length }} soru ·
        <button type="button" class="metin-dugme" @click="test = null">Listeye dön</button>
      </p>
      <TestOyna
        :sorular="test"
        mod="aninda"
        etiket-goster
        :baslik-duzeyi="2"
        oto-odak
        @bitti="bitti"
        @yeniden="test = null"
      />
    </template>

    <template v-else-if="!listedekiler.length">
      <div class="bos-durum">
        <p ref="bosBaslik" tabindex="-1"><strong>Tekrar listen boş.</strong></p>
        <p class="not">
          Ünite sorularında, deneme sınavlarında ve tekrar testlerinde yanlış cevapladığın ya da boş bıraktığın
          sorular buraya otomatik eklenir.
          Bir soruyu art arda {{ TEKRAR_CIKIS_SERISI }} kez doğru cevaplayınca listeden çıkar.
        </p>
      </div>
    </template>

    <template v-else>
      <h2 ref="listeBaslik" class="sr-only" tabindex="-1">Tekrar bekleyen sorular: {{ listedekiler.length }}</h2>
      <div class="tekrar-ozet">
        <div>
          <div class="sayi">{{ listedekiler.length }}</div>
          <div class="not">soru tekrar bekliyor</div>
        </div>
        <div class="tekrar-ust-dugmeler">
          <label class="satir-ici">
            En fazla
            <select v-model.number="sinir">
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="40">40</option>
              <option :value="0">tümü</option>
            </select>
            soru
          </label>
          <button type="button" class="dugme" @click="testBaslat(null)">
            Karışık tekrar testi<span class="sr-only">: tüm derslerden {{ testAdet(listedekiler.length) }} soru</span>
          </button>
        </div>
      </div>
      <p class="not">
        Her doğru cevap serini 1 artırır<span aria-hidden="true"> (●)</span>, yanlış cevap sıfırlar. Seri {{ TEKRAR_CIKIS_SERISI }} olunca soru listeden çıkar.
      </p>

      <div v-for="x in dersBazinda" :key="x.d.slug" class="ders-tekrar">
        <div class="ders-tekrar-baslik">
          <h3 class="ders-tekrar-h">
            <button
              type="button"
              class="acilir"
              :aria-expanded="acik[x.d.slug] ? 'true' : 'false'"
              :aria-controls="`tekrar-liste-${x.d.slug}`"
              @click="acik[x.d.slug] = !acik[x.d.slug]"
            >
              <span class="acilir-ok" :class="{ acik: acik[x.d.slug] }" aria-hidden="true">▸</span>{{ x.d.ad }}
              <span class="rozet">{{ x.sorular.length }}<span class="sr-only"> soru</span></span>
            </button>
          </h3>
          <span class="ders-tekrar-dugmeler">
            <button type="button" class="dugme kucuk" @click="testBaslat(x.d.slug)">
              Bu dersten test<span class="sr-only">: {{ x.d.ad }}, {{ testAdet(x.sorular.length) }} soru</span>
            </button>
            <button type="button" class="dugme kucuk ikincil" @click="temizle(x.d.slug)">
              Temizle<span class="sr-only">: {{ x.d.ad }} tekrar listesi</span>
            </button>
          </span>
        </div>
        <ul v-show="acik[x.d.slug]" :id="`tekrar-liste-${x.d.slug}`" class="tekrar-liste" role="list">
          <li v-for="s in x.sorular" :key="s.id">
            <span class="seri" :title="`Seri: ${durum.tekrar[s.id]?.seri ?? 0}/${TEKRAR_CIKIS_SERISI}`">
              <span v-for="n in TEKRAR_CIKIS_SERISI" :key="n" aria-hidden="true">{{ n <= (durum.tekrar[s.id]?.seri ?? 0) ? '●' : '○' }}</span>
              <span class="sr-only">Seri {{ durum.tekrar[s.id]?.seri ?? 0 }} / {{ TEKRAR_CIKIS_SERISI }}. </span>
            </span>
            <span class="tekrar-soru">
              <span v-html="soruBicimle(s.soru)" />
              <small>
                <a :href="uniteLink(s)">{{ yerAdi(s) }}</a> · {{ durum.tekrar[s.id]?.yanlis }} kez yanlış
              </small>
            </span>
          </li>
        </ul>
      </div>
    </template>
  </div>
</template>
