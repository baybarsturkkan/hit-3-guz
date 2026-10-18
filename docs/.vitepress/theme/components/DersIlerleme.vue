<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { durum, yukle } from '../store'
import { dersBul, iki, uniteId, VIZE_SON_UNITE } from '../../dersler'
import { uniteVarMi } from '../veri'

const props = defineProps<{ ders: string }>()
onMounted(yukle)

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
const gruplar = computed(() => [
  { baslik: `Vize konuları · Ünite 1–${VIZE_SON_UNITE}`, liste: uniteler.value.slice(0, VIZE_SON_UNITE) },
  { baslik: `Final için ek konular · Ünite ${VIZE_SON_UNITE + 1}–14`, liste: uniteler.value.slice(VIZE_SON_UNITE) },
])
</script>

<template>
  <div class="kutu-bilesen ders-ilerleme">
    <div class="ilerleme-ozet">
      <div class="ilerleme buyuk"><div :style="{ width: (tamamSayi / d.uniteler.length) * 100 + '%' }" /></div>
      <span class="not">{{ tamamSayi }} / {{ d.uniteler.length }} ünite çalışıldı</span>
    </div>
    <div class="hizli-linkler">
      <a class="dugme" :href="withBase(`/deneme?ders=${d.slug}&tur=vize`)">Vize denemesi</a>
      <a class="dugme" :href="withBase(`/deneme?ders=${d.slug}&tur=final`)">Final denemesi</a>
      <a class="dugme ikincil" :href="withBase(`/kartlar?ders=${d.slug}`)">Bilgi kartları</a>
      <a class="dugme ikincil" :href="withBase('/tekrar')">Tekrar listesi ({{ tekrarSayi }})</a>
    </div>
    <div v-for="g in gruplar" :key="g.baslik">
      <h3>{{ g.baslik }}</h3>
      <ol class="unite-listesi">
        <li v-for="u in g.liste" :key="u.no" :class="{ tamam: u.tamam, bekliyor: !u.hazir }">
          <span class="isaret" :aria-label="u.tamam ? 'çalışıldı' : 'çalışılmadı'">{{ u.tamam ? '✓' : u.no }}</span>
          <a v-if="u.hazir" :href="withBase(`/${d.slug}/${iki(u.no)}`)">{{ u.ad }}</a>
          <span v-else>{{ u.ad }} <small>(hazırlanıyor)</small></span>
          <span v-if="u.skor !== undefined" class="rozet" title="Ünite testi en iyi skor">{{ u.skor }}</span>
        </li>
      </ol>
    </div>
  </div>
</template>
