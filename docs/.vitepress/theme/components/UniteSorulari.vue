<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import TestOyna from './TestOyna.vue'
import { skorKaydet } from '../store'
import { uniteCoz } from '../../dersler'
import { uniteYukleId, karistir, type KonumluSoru } from '../veri'

const props = defineProps<{ id: string }>()

const tum = ref<KonumluSoru[]>([])
const sorular = ref<KonumluSoru[]>([])
const yukleniyor = ref(true)
const karisik = ref(false)

onMounted(async () => {
  const v = await uniteYukleId(props.id)
  const { slug, unite } = uniteCoz(props.id)
  tum.value = (v?.sorular ?? []).map((s) => ({ ...s, ders: slug, unite }))
  sorular.value = tum.value
  yukleniyor.value = false
})

function yeniden() {
  sorular.value = karisik.value ? karistir(tum.value) : [...tum.value]
}
</script>

<template>
  <section class="kutu-bilesen">
    <h2 :id="`sorular-${id}`" tabindex="-1">Ünite soruları</h2>
    <p v-if="yukleniyor" class="not bekleme">Sorular yükleniyor…</p>
    <template v-else>
      <p class="not">
        {{ tum.length }} soru · Her cevaptan sonra açıklamayı oku. Yanlışların otomatik olarak
        <a :href="withBase('/tekrar')">tekrar listene</a> eklenir.
        <label class="satir-ici"><input v-model="karisik" type="checkbox" @change="yeniden" /> Karışık sırala</label>
      </p>
      <TestOyna :sorular="sorular" mod="aninda" @bitti="(s) => skorKaydet(id, s.dogru, s.toplam)" @yeniden="yeniden" />
    </template>
  </section>
</template>
