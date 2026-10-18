<script setup lang="ts">
import { onMounted, ref } from 'vue'
import BilgiKartlari from './BilgiKartlari.vue'
import { DERSLER, dersBul } from '../../dersler'

const ders = ref(DERSLER[0].slug)
onMounted(() => {
  const q = new URLSearchParams(window.location.search).get('ders')
  if (q && dersBul(q)) ders.value = q
})
</script>

<template>
  <div class="kutu-bilesen">
    <div class="secim-grup">
      <button v-for="d in DERSLER" :key="d.slug" type="button" class="cip" :class="{ aktif: ders === d.slug }" @click="ders = d.slug">
        {{ d.kisa }}
      </button>
    </div>
    <BilgiKartlari :key="ders" :ders="ders" />
  </div>
</template>
