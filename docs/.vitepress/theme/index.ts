import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import './custom.css'

import AnaSayfa from './components/AnaSayfa.vue'
import BilgiKartlari from './components/BilgiKartlari.vue'
import CalistimButonu from './components/CalistimButonu.vue'
import DenemeSinavi from './components/DenemeSinavi.vue'
import DersIlerleme from './components/DersIlerleme.vue'
import KartDestesi from './components/KartDestesi.vue'
import TekrarListesi from './components/TekrarListesi.vue'
import UniteSorulari from './components/UniteSorulari.vue'

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      // Varsayılan footer kenar çubuklu sayfalarda görünmediği için uyarı ayrıca eklenir.
      'doc-footer-before': () =>
        h(
          'p',
          { class: 'gayriresmi' },
          'Gönüllü ve gayriresmî bir özet; İstanbul Üniversitesi veya AUZEF ile bağlantısı yoktur. Sınava hazırlanırken resmî e-kitabı esas al.',
        ),
    }),
  enhanceApp({ app }) {
    app.component('AnaSayfa', AnaSayfa)
    app.component('BilgiKartlari', BilgiKartlari)
    app.component('CalistimButonu', CalistimButonu)
    app.component('DenemeSinavi', DenemeSinavi)
    app.component('DersIlerleme', DersIlerleme)
    app.component('KartDestesi', KartDestesi)
    app.component('TekrarListesi', TekrarListesi)
    app.component('UniteSorulari', UniteSorulari)
  },
} satisfies Theme
