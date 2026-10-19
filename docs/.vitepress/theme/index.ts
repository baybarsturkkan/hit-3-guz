import { h, nextTick, ref } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { inBrowser, type Theme } from 'vitepress'
import './custom.css'

import AnaSayfa from './components/AnaSayfa.vue'
import BilgiKartlari from './components/BilgiKartlari.vue'
import CalistimButonu from './components/CalistimButonu.vue'
import DenemeSinavi from './components/DenemeSinavi.vue'
import DersIlerleme from './components/DersIlerleme.vue'
import KartDestesi from './components/KartDestesi.vue'
import TekrarListesi from './components/TekrarListesi.vue'
import UniteSorulari from './components/UniteSorulari.vue'

/* ---------- Ekran okuyucu desteği (görünür hiçbir şey eklemez) ---------- */

const SITE_EKI = ' | HİT 3 Güz'

/** Görünmez canlı bölgede okunacak metin; SPA gezinmesinde yeni sayfanın adını duyurur. */
const duyuru = ref('')

function sayfaAdi(): string {
  const baslik = document.title.endsWith(SITE_EKI)
    ? document.title.slice(0, -SITE_EKI.length)
    : document.title
  if (baslik.trim()) return baslik.trim()
  const h1 = document.querySelector('#VPContent h1')
  return (h1?.textContent || '').replace(/​/g, '').trim()
}

/** Programatik odak alabilmesi için öğeye tabindex="-1" verip odaklar (kaydırmadan). */
function odakla(el: HTMLElement | null): boolean {
  if (!el) return false
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
  return document.activeElement === el
}

/** Yeni sayfa açılınca odak ana içerik başlığına (H1) ya da adres çubuğundaki #bölüme taşınır. */
function odagiIcerigeTasi(): boolean {
  const hash = decodeURIComponent(location.hash.slice(1))
  if (hash && odakla(document.getElementById(hash))) return true
  const h1 = document.querySelector<HTMLElement>('#VPContent .vp-doc h1, #VPContent .VPHero h1, #VPContent h1')
  if (odakla(h1)) return true
  odakla(document.getElementById('VPContent'))
  return false
}

function sayfaDegistiDuyur() {
  const ad = sayfaAdi()
  // Aynı metin art arda gelirse de okunsun diye önce boşaltılır.
  duyuru.value = ''
  window.setTimeout(() => {
    duyuru.value = ad ? `${ad} sayfası açıldı` : 'Sayfa açıldı'
  }, 120)
}

/**
 * Varsayılan temada İngilizce kalan görünmez etiketler (bileşen dosyalarına dokunmadan) Türkçeleştirilir.
 * Yalnızca aria-label / görünmez (visually-hidden) metinler değişir.
 */
function etiketleriTurkcele() {
  const metin = (sec: string, yeni: string) => {
    document.querySelectorAll(sec).forEach((el) => {
      if (el.textContent?.trim() !== yeni) el.textContent = yeni
    })
  }
  const etiket = (sec: string, yeni: string) => {
    document.querySelectorAll(sec).forEach((el) => {
      if (el.getAttribute('aria-label') !== yeni) el.setAttribute('aria-label', yeni)
    })
  }
  metin('#main-nav-aria-label', 'Ana menü')
  metin('#sidebar-aria-label', 'Kenar menüsü')
  metin('#doc-footer-aria-label', 'Önceki ve sonraki sayfa')
  etiket('.VPNavBarHamburger', 'Menü')
  etiket('.VPNavBarExtra > button, .VPNavBarExtra .button', 'Diğer ayarlar')
  // Kenar menüsündeki daralt/genişlet okları: Türkçe ad ve açık/kapalı durumu.
  document.querySelectorAll<HTMLElement>('.VPSidebarItem .caret[role="button"]').forEach((el) => {
    const oge = el.closest('.VPSidebarItem')
    const grup = oge?.querySelector('.item .text')?.textContent?.trim()
    const ad = grup ? `${grup} bölümü` : 'Bölüm'
    if (el.getAttribute('aria-label') !== ad) el.setAttribute('aria-label', ad)
    const acik = oge?.classList.contains('collapsed') ? 'false' : 'true'
    if (el.getAttribute('aria-expanded') !== acik) el.setAttribute('aria-expanded', acik)
  })
}

let bekleyen = false
function etiketleriPlanla() {
  if (bekleyen) return
  bekleyen = true
  window.setTimeout(() => {
    bekleyen = false
    etiketleriTurkcele()
  }, 50)
}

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
      // Görünmez duyuru bölgesi (yalnız ekran okuyucu).
      'layout-bottom': () =>
        h(
          'div',
          { id: 'sayfa-duyurusu', class: 'sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
          duyuru.value,
        ),
    }),
  enhanceApp({ app, router }) {
    app.component('AnaSayfa', AnaSayfa)
    app.component('BilgiKartlari', BilgiKartlari)
    app.component('CalistimButonu', CalistimButonu)
    app.component('DenemeSinavi', DenemeSinavi)
    app.component('DersIlerleme', DersIlerleme)
    app.component('KartDestesi', KartDestesi)
    app.component('TekrarListesi', TekrarListesi)
    app.component('UniteSorulari', UniteSorulari)

    if (!inBrowser) return

    // İlk yüklemede odak taşınmaz (tarayıcı ve ekran okuyucu sayfayı zaten baştan okur); yalnız etiketler düzeltilir.
    const gozlemci = new MutationObserver(etiketleriPlanla)
    const baslat = () => {
      gozlemci.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class'],
      })
      etiketleriPlanla()
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat, { once: true })
    else baslat()

    // router.go() ilk yüklemede de bu kancayı çağırır; o çağrı atlanır.
    let ilkYukleme = true
    const onceki = router.onAfterRouteChanged
    router.onAfterRouteChanged = async (to) => {
      await onceki?.(to)
      if (ilkYukleme) {
        ilkYukleme = false
        return
      }
      await nextTick()
      // Varsayılan tema gezinmeden sonra odağı sayfa başına alır; ondan sonra çalışmak için kısa bekleme.
      window.setTimeout(() => {
        // Başlığa odaklanmak ekran okuyucuya başlığı zaten okutur; duyuru yalnızca
        // odak bir başlığa taşınamazsa yapılır (aksi hâlde başlık iki kez okunur).
        if (!odagiIcerigeTasi()) sayfaDegistiDuyur()
        etiketleriPlanla()
      }, 60)
    }
  },
} satisfies Theme
