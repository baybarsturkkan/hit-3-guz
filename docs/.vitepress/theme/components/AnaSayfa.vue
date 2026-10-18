<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { durum, yukle } from '../store'
import { DERSLER, uniteId } from '../../dersler'
import { uniteVarMi } from '../veri'

onMounted(yukle)

const kartlar = computed(() =>
  DERSLER.map((d) => {
    const hazir = d.uniteler.filter((_, i) => uniteVarMi(d.slug, i + 1)).length
    const tamam = d.uniteler.filter((_, i) => durum.calistim[uniteId(d.slug, i + 1)]).length
    const tekrar = Object.keys(durum.tekrar).filter((id) => id.startsWith(d.slug + '-')).length
    return { d, hazir, tamam, tekrar }
  }),
)
const toplamTekrar = computed(() => Object.keys(durum.tekrar).length)
</script>

<template>
  <div class="ana-sayfa">
    <div class="ders-izgara">
      <a v-for="k in kartlar" :key="k.d.slug" class="ders-karti" :href="withBase(`/${k.d.slug}/`)">
        <span class="ders-adi">{{ k.d.ad }}</span>
        <span class="ilerleme"><span :style="{ width: (k.tamam / 14) * 100 + '%' }" /></span>
        <span class="ders-alt">
          <span>{{ k.tamam }}/14 çalışıldı</span>
          <span v-if="k.hazir < 14">{{ k.hazir }}/14 ünite hazır</span>
          <span v-if="k.tekrar" class="rozet">{{ k.tekrar }} tekrar</span>
        </span>
      </a>
    </div>
    <p v-if="toplamTekrar" class="tekrar-hatirlatma">
      Tekrar listende <strong>{{ toplamTekrar }}</strong> soru var.
      <a :href="withBase('/tekrar')">Şimdi tekrar et →</a>
    </p>
  </div>
</template>
