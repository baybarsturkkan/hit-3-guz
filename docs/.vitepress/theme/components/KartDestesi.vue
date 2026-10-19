<script setup lang="ts">
import { onMounted, ref } from 'vue'
import BilgiKartlari from './BilgiKartlari.vue'
import { DERSLER, dersBul } from '../../dersler'

const ders = ref(DERSLER[0].slug)
const duyuru = ref('')
onMounted(() => {
  const q = new URLSearchParams(window.location.search).get('ders')
  if (q && dersBul(q)) ders.value = q
})
function sec(slug: string) {
  if (ders.value === slug) return
  ders.value = slug
  duyuru.value = `${dersBul(slug)?.ad} kartları seçildi.`
}
</script>

<template>
  <div class="kutu-bilesen">
    <div class="secim-grup" role="group" aria-label="Ders">
      <button
        v-for="d in DERSLER"
        :key="d.slug"
        type="button"
        class="cip"
        :class="{ aktif: ders === d.slug }"
        :aria-pressed="ders === d.slug"
        @click="sec(d.slug)"
      >
        {{ d.kisa }}<span v-if="d.ad !== d.kisa" class="sr-only"> ({{ d.ad }})</span>
      </button>
    </div>
    <p class="sr-only" aria-live="polite" aria-atomic="true">{{ duyuru }}</p>
    <BilgiKartlari :key="ders" :ders="ders" />
  </div>
</template>
