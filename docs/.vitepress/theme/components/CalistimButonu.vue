<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { calistimDegistir, durum, yukle } from '../store'
import { uniteCoz, iki } from '../../dersler'

const props = defineProps<{ id: string }>()
onMounted(yukle)

const tamam = computed(() => !!durum.calistim[props.id])
const skor = computed(() => durum.skor[props.id])
const { ders, unite } = uniteCoz(props.id)
const sonraki = computed(() =>
  ders && unite < ders.uniteler.length ? { link: withBase(`/${ders.slug}/${iki(unite + 1)}`), ad: ders.uniteler[unite] } : null,
)
</script>

<template>
  <div class="calistim">
    <!-- Ad sabit kalır, durum aria-pressed ile okunur ("basılı" / "basılı değil"). -->
    <button
      type="button"
      class="dugme"
      :class="{ tamam }"
      :aria-pressed="tamam"
      aria-label="Bu üniteyi çalıştım"
      @click="calistimDegistir(id)"
    >
      {{ tamam ? '✓ Bu üniteyi çalıştım' : 'Bu üniteyi çalıştım olarak işaretle' }}
    </button>
    <span v-if="skor" class="not">
      <span aria-hidden="true">Ünite testi en iyi skorun: {{ skor.enIyi }}/100</span>
      <span class="sr-only">Ünite testi en iyi skorun: 100 üzerinden {{ skor.enIyi }}</span>
    </span>
    <a v-if="sonraki" class="not" :href="sonraki.link">Sonraki ünite: {{ sonraki.ad }}<span aria-hidden="true"> →</span></a>
  </div>
</template>
