<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { durum, yukle } from '../store'
import { dersBul, iki, uniteId, VIZE_SON_UNITE } from '../../dersler'
import { uniteVarMi } from '../veri'

const props = defineProps<{ ders: string }>()
onMounted(yukle)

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

const d = dersBul(props.ders)!
const uniteler = computed(() =>
  d.uniteler.map((ad, i) => {
    const no = i + 1
    const id = uniteId(d.slug, no)
    return { no, ad, id, hazir: uniteVarMi(d.slug, no), tamam: !!durum.calistim[id], skor: durum.skor[id]?.enIyi }
  }),
)
const tamamSayi = computed(() => uniteler.value.filter((u) => u.tamam).length)
const tekrarSayi = computed(() => Object.keys(durum.tekrar).filter((id) => id.startsWith(d.slug + '-')).length)
const ortalama = computed(() => {
  const s = uniteler.value.filter((u) => u.skor !== undefined).map((u) => u.skor as number)
  return s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length) : null
})
const ilerlemeMetni = computed(
  () =>
    (tamamSayi.value
      ? `${d.uniteler.length} üniteden ${kacinin(tamamSayi.value)} çalışıldı`
      : `${d.uniteler.length} üniteden hiçbiri henüz çalışılmadı`) +
    (ortalama.value !== null ? `, ünite testlerinde ortalama başarı yüzde ${ortalama.value}` : ''),
)
const gruplar = computed(() => [
  { baslik: `Vize konuları · Ünite 1–${VIZE_SON_UNITE}`, liste: uniteler.value.slice(0, VIZE_SON_UNITE) },
  { baslik: `Final için ek konular · Ünite ${VIZE_SON_UNITE + 1}–14`, liste: uniteler.value.slice(VIZE_SON_UNITE) },
])
</script>

<template>
  <div class="kutu-bilesen ders-ilerleme">
    <div class="ilerleme-ozet">
      <div
        class="ilerleme buyuk"
        role="progressbar"
        aria-valuemin="0"
        :aria-valuemax="d.uniteler.length"
        :aria-valuenow="tamamSayi"
        :aria-valuetext="ilerlemeMetni"
        :aria-label="`${d.ad} ilerlemesi`"
      >
        <div :style="{ width: (tamamSayi / d.uniteler.length) * 100 + '%' }" />
      </div>
      <!-- Aynı bilgi ilerleme çubuğunun aria-valuetext'inde; iki kez okunmasın. -->
      <span class="not" aria-hidden="true">{{ tamamSayi }} / {{ d.uniteler.length }} ünite çalışıldı</span>
    </div>
    <div class="hizli-linkler">
      <a class="dugme" :href="withBase(`/deneme?ders=${d.slug}&tur=vize`)">Vize denemesi</a>
      <a class="dugme" :href="withBase(`/deneme?ders=${d.slug}&tur=final`)">Final denemesi</a>
      <a class="dugme ikincil" :href="withBase(`/kartlar?ders=${d.slug}`)">Bilgi kartları</a>
      <a class="dugme ikincil" :href="withBase('/tekrar')"><span>Tekrar listesi ({{ tekrarSayi }}<span class="sr-only"> soru</span>)</span></a>
    </div>
    <div v-for="g in gruplar" :key="g.baslik">
      <!-- Sayfa başlığı H1 olduğundan grup başlıkları H2; görünüm eski H3 ile aynı. -->
      <h2 class="grup-baslik">{{ g.baslik }}</h2>
      <ol class="unite-listesi" role="list">
        <li v-for="u in g.liste" :key="u.no" :class="{ tamam: u.tamam, bekliyor: !u.hazir }">
          <span class="isaret" aria-hidden="true">{{ u.tamam ? '✓' : u.no }}</span>
          <span class="sr-only">Ünite {{ u.no }}, {{ u.tamam ? 'çalışıldı' : 'çalışılmadı' }}:</span>
          <a v-if="u.hazir" :href="withBase(`/${d.slug}/${iki(u.no)}`)">{{ u.ad }}</a>
          <span v-else>{{ u.ad }} <small>(hazırlanıyor)</small></span>
          <span v-if="u.skor !== undefined" class="rozet" title="Ünite testi en iyi skor">
            <span aria-hidden="true">{{ u.skor }}</span>
            <span class="sr-only">Ünite testi en iyi skor: 100 üzerinden {{ u.skor }}</span>
          </span>
        </li>
      </ol>
    </div>
  </div>
</template>

<style scoped>
/* VitePress'in .vp-doc h3 görünümü (H2'ye çevrildiği için kenarlık/boşluk sıfırlanır). */
.vp-doc .ders-ilerleme h2.grup-baslik,
.ders-ilerleme h2.grup-baslik {
  position: relative;
  margin: 32px 0 0;
  padding-top: 0;
  border-top: 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  letter-spacing: -0.01em;
  outline: none;
}
</style>
