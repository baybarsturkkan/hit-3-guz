<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { withBase } from 'vitepress'
import { durum, yukle } from '../store'
import { DERSLER, uniteId } from '../../dersler'
import { uniteVarMi } from '../veri'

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

const kartlar = computed(() =>
  DERSLER.map((d) => {
    const hazir = d.uniteler.filter((_, i) => uniteVarMi(d.slug, i + 1)).length
    const tamam = d.uniteler.filter((_, i) => durum.calistim[uniteId(d.slug, i + 1)]).length
    const tekrar = Object.keys(durum.tekrar).filter((id) => id.startsWith(d.slug + '-')).length
    const skorlar = d.uniteler.map((_, i) => durum.skor[uniteId(d.slug, i + 1)]?.enIyi).filter((s) => s !== undefined) as number[]
    const ortalama = skorlar.length ? Math.round(skorlar.reduce((a, b) => a + b, 0) / skorlar.length) : null
    const ilerleme =
      (tamam ? `14 üniteden ${kacinin(tamam)} çalışıldı` : '14 üniteden hiçbiri henüz çalışılmadı') + (ortalama !== null ? `, ünite testlerinde ortalama başarı yüzde ${ortalama}` : '')
    return { d, hazir, tamam, tekrar, ilerleme }
  }),
)
const toplamTekrar = computed(() => Object.keys(durum.tekrar).length)
</script>

<template>
  <div class="ana-sayfa">
    <h2 class="sr-only">Dersler</h2>
    <ul class="ders-izgara" role="list">
      <li v-for="k in kartlar" :key="k.d.slug" class="ders-karti">
        <!-- Başlıktaki bağlantı ::after ile tüm kartı kaplar; kart tek bir bağlantıdır. -->
        <h3 class="ders-adi">
          <a class="ders-link" :href="withBase(`/${k.d.slug}/`)">{{ k.d.ad }}</a>
        </h3>
        <span
          class="ilerleme"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="14"
          :aria-valuenow="k.tamam"
          :aria-valuetext="k.ilerleme"
          :aria-label="`${k.d.ad} ilerlemesi`"
        ><span :style="{ width: (k.tamam / 14) * 100 + '%' }" /></span>
        <span class="ders-alt">
          <!-- Çalışılan ünite sayısı ilerleme çubuğunun aria-valuetext'inde okunur. -->
          <span aria-hidden="true">{{ k.tamam }}/14 çalışıldı</span>
          <span v-if="k.hazir < 14">
            <span aria-hidden="true">{{ k.hazir }}/14 ünite hazır</span>
            <span class="sr-only">{{ k.hazir ? `14 üniteden ${kacinin(k.hazir)} hazır.` : 'Üniteler hazırlanıyor.' }}</span>
          </span>
          <span v-if="k.tekrar" class="rozet">
            <span aria-hidden="true">{{ k.tekrar }} tekrar</span>
            <span class="sr-only">Tekrar listesinde {{ k.tekrar }} soru.</span>
          </span>
        </span>
      </li>
    </ul>
    <p v-if="toplamTekrar" class="tekrar-hatirlatma">
      Tekrar listende <strong>{{ toplamTekrar }}</strong> soru var.
      <a :href="withBase('/tekrar')">Şimdi tekrar et<span aria-hidden="true"> →</span></a>
    </p>
  </div>
</template>

<style scoped>
/* ul/li yapısı eski bağlantı-ızgara görünümünü korur. */
.vp-doc ul.ders-izgara,
ul.ders-izgara {
  list-style: none;
  margin: 0;
  padding: 0;
}
.vp-doc .ders-izgara > li.ders-karti,
.ders-izgara > li.ders-karti {
  margin: 0;
}
.vp-doc .ders-karti h3.ders-adi,
.ders-karti h3.ders-adi {
  /* .vp-doc h3 position: relative verir; bağlantının ::after'ı başlığı değil kartı kaplasın. */
  position: static;
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: normal;
}
</style>
