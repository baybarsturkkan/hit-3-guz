<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import TestOyna from './TestOyna.vue'
import { DERSLER, dersBul, iki } from '../../dersler'
import { TEKRAR_CIKIS_SERISI, denemeKaydet, durum, tekrarTemizle, tekrardanCikar, yukle } from '../store'
import { bicimle, idIleSorular, karistir, uniteVarMi, type KonumluSoru } from '../veri'

const sorular = ref<KonumluSoru[]>([])
const yukleniyor = ref(true)
const test = ref<KonumluSoru[] | null>(null)
const testDers = ref<string | null>(null)
const acik = ref<Record<string, boolean>>({})
const sinir = ref(20)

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
watch(test, (t) => {
  if (!t) listeyiYukle()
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
  if (window.confirm(`${dersBul(slug)?.ad} tekrar listesi silinsin mi?`)) tekrarTemizle(slug)
}

const uniteLink = (s: KonumluSoru) =>
  withBase(s.unite && uniteVarMi(s.ders, s.unite) ? `/${s.ders}/${iki(s.unite)}` : `/${s.ders}/`)
const yerAdi = (s: KonumluSoru) => [s.unite ? `Ünite ${s.unite}` : '', s.kaynak ? (s.kaynak.some((k) => k !== 'Ek soru') ? 'Çıkmış soru' : 'Ek soru') : ''].filter(Boolean).join(' · ')
</script>

<template>
  <div class="kutu-bilesen">
    <p v-if="yukleniyor" class="not">Liste yükleniyor…</p>

    <template v-else-if="test">
      <p class="not">
        <strong>{{ testDers ? dersBul(testDers)?.ad : 'Karışık' }}</strong> tekrar testi · {{ test.length }} soru ·
        <a href="#" @click.prevent="test = null">Listeye dön</a>
      </p>
      <TestOyna :sorular="test" mod="aninda" etiket-goster @bitti="bitti" @yeniden="test = null" />
    </template>

    <template v-else-if="!listedekiler.length">
      <div class="bos-durum">
        <p><strong>Tekrar listen boş.</strong></p>
        <p class="not">
          Ünite sorularında, deneme sınavlarında ve tekrar testlerinde yanlış cevapladığın ya da boş bıraktığın
          sorular buraya otomatik eklenir.
          Bir soruyu art arda {{ TEKRAR_CIKIS_SERISI }} kez doğru cevaplayınca listeden çıkar.
        </p>
      </div>
    </template>

    <template v-else>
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
          <button type="button" class="dugme" @click="testBaslat(null)">Karışık tekrar testi</button>
        </div>
      </div>
      <p class="not">
        Her doğru cevap serini 1 artırır (●), yanlış cevap sıfırlar. Seri {{ TEKRAR_CIKIS_SERISI }} olunca soru listeden çıkar.
      </p>

      <div v-for="x in dersBazinda" :key="x.d.slug" class="ders-tekrar">
        <div class="ders-tekrar-baslik">
          <button type="button" class="acilir" :aria-expanded="!!acik[x.d.slug]" @click="acik[x.d.slug] = !acik[x.d.slug]">
            {{ acik[x.d.slug] ? '▾' : '▸' }} {{ x.d.ad }} <span class="rozet">{{ x.sorular.length }}</span>
          </button>
          <span class="ders-tekrar-dugmeler">
            <button type="button" class="dugme kucuk" @click="testBaslat(x.d.slug)">Bu dersten test</button>
            <button type="button" class="dugme kucuk ikincil" @click="temizle(x.d.slug)">Temizle</button>
          </span>
        </div>
        <ul v-if="acik[x.d.slug]" class="tekrar-liste">
          <li v-for="s in x.sorular" :key="s.id">
            <span class="seri" :title="`Seri: ${durum.tekrar[s.id]?.seri ?? 0}/${TEKRAR_CIKIS_SERISI}`">
              <span v-for="n in TEKRAR_CIKIS_SERISI" :key="n">{{ n <= (durum.tekrar[s.id]?.seri ?? 0) ? '●' : '○' }}</span>
            </span>
            <span class="tekrar-soru">
              <span v-html="bicimle(s.soru)" />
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
