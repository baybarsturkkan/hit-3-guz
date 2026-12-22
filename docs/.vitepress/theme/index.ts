import { defineComponent, h, nextTick, provide, ref } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { inBrowser, useData, type Theme } from 'vitepress'
import './custom.css'

import AnaSayfa from './components/AnaSayfa.vue'
import BilgiKartlari from './components/BilgiKartlari.vue'
import CalistimButonu from './components/CalistimButonu.vue'
import DenemeSinavi from './components/DenemeSinavi.vue'
import DersIlerleme from './components/DersIlerleme.vue'
import KartDestesi from './components/KartDestesi.vue'
import TekrarListesi from './components/TekrarListesi.vue'
import UniteSorulari from './components/UniteSorulari.vue'

/* ---------- Geçişler (hareketi azalt ayarı açıksa hiçbiri çalışmaz) ---------- */

const azHareket = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Yeni sayfanın içeriği yumuşakça belirir; menüler yerinde kalır. */
function sayfaBelirsin() {
  if (azHareket()) return
  document
    .querySelector('#VPContent .content-container, #VPContent .VPHome, #VPContent .NotFound')
    ?.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], {
      duration: 280,
      easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
    })
}

/** "Bu sayfada" bağlantılarında bölüme atlamak yerine kayılır; sayfa değişiminde kaydırma anlık kalır. */
function bolumeKay(e: MouseEvent) {
  const kok = document.documentElement
  const birak = () => kok.classList.remove('yumusak-kaydir')
  birak()
  if (!(e.target as Element | null)?.closest?.('.outline-link, .VPLocalNavOutlineDropdown a')) return
  kok.classList.add('yumusak-kaydir')
  // Kaydırma sürerken kaldırılırsa sayfa hedefe zıplar.
  document.addEventListener('scrollend', birak, { once: true })
  window.setTimeout(birak, 3000) // scrollend desteklemeyen tarayıcılar
}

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
function ozellik(el: Element, ad: string, deger: string | null) {
  if (el.getAttribute(ad) === deger) return
  if (deger === null) el.removeAttribute(ad)
  else el.setAttribute(ad, deger)
}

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
  // Kenar menüsü grupları: tema iç içe iki düğme üretir. Açılır grupta satırın kendisi tek düğme olur
  // (açık/kapalı durumuyla), ok yalnız görseldir; açılmayan grup düğme değil başlıktır.
  document.querySelectorAll('.VPSidebarItem > .item[tabindex], .VPSidebarItem > .item[role]').forEach((el) => {
    const oge = el.parentElement!
    if (oge.classList.contains('is-link')) return
    if (oge.classList.contains('collapsible')) {
      ozellik(el, 'aria-expanded', oge.classList.contains('collapsed') ? 'false' : 'true')
      const ok = el.querySelector('.caret')
      if (ok) {
        ozellik(ok, 'role', null)
        ozellik(ok, 'tabindex', null)
        ozellik(ok, 'aria-label', null)
        ozellik(ok, 'aria-hidden', 'true')
      }
    } else {
      ozellik(el, 'role', null)
      ozellik(el, 'tabindex', null)
    }
  })
  document.querySelectorAll('.DocSearch-Button-Keys').forEach((el) => ozellik(el, 'aria-hidden', 'true'))
  // Ana sayfa ve 404 düzeninde <main> yok; belge sayfalarında temanın kendi <main>'i kullanılır.
  const icerik = document.getElementById('VPContent')
  if (icerik) ozellik(icerik, 'role', icerik.querySelector('main') ? null : 'main')
  tablolariDenetle()
  aramayiDuzenle()
}

/**
 * Tema arama penceresini "düğme" rolüyle açar ve sonuç sayısını duyurmaz. Pencere iletişim kutusu,
 * giriş alanı sonuç listesine bağlı arama kutusu olur; sonuç sayısı yazma durunca okunur.
 */
let aramaZamani: number | undefined
/** Arama açılmadan önce odakta olan öğe ve açıldığı adres: vazgeçilince odak oraya döner. */
let aramaOncesi: HTMLElement | null = null
let aramaAdresi: string | null = null
function odagiIzle(e: FocusEvent) {
  const el = e.target as HTMLElement | null
  if (el && !el.closest?.('.VPLocalSearchBox')) aramaOncesi = el
}
function aramayiDuzenle() {
  const pencere = document.querySelector('.VPLocalSearchBox')
  if (pencere) aramaAdresi ??= location.href
  else if (aramaAdresi !== null) {
    const vazgecildi = aramaAdresi === location.href
    aramaAdresi = null
    if (vazgecildi && document.activeElement === document.body && aramaOncesi?.isConnected)
      aramaOncesi.focus({ preventScroll: true })
  }
  const giris = pencere?.querySelector<HTMLInputElement>('.search-input')
  if (!pencere || !giris) return
  ozellik(pencere, 'role', 'dialog')
  ozellik(pencere, 'aria-modal', 'true')
  ozellik(pencere, 'aria-label', 'Sitede ara')
  for (const ad of ['aria-labelledby', 'aria-expanded', 'aria-haspopup', 'aria-owns']) ozellik(pencere, ad, null)
  pencere.querySelectorAll('kbd[aria-label]').forEach((el) => ozellik(el, 'role', 'img'))
  // Sonuçlar arasında oklarla gezilir, Enter açar; içteki bağlantı ayrı bir Tab durağı olmasın.
  pencere.querySelectorAll('.results a.result').forEach((el) => ozellik(el, 'tabindex', '-1'))
  const sayi = pencere.querySelectorAll('.results .result').length
  ozellik(giris, 'role', 'combobox')
  ozellik(giris, 'aria-expanded', sayi ? 'true' : 'false')
  ozellik(giris, 'aria-haspopup', 'listbox')

  let bolge = pencere.querySelector<HTMLElement>('.arama-duyurusu')
  if (!bolge) {
    bolge = document.createElement('div')
    bolge.className = 'arama-duyurusu sr-only'
    bolge.setAttribute('role', 'status')
    pencere.querySelector('.shell')?.append(bolge)
  }
  const metin = !giris.value.trim() ? '' : sayi ? `${sayi} sonuç` : 'Sonuç bulunamadı'
  window.clearTimeout(aramaZamani)
  aramaZamani = window.setTimeout(() => {
    if (bolge.textContent !== metin) bolge.textContent = metin
  }, 600)
}

/** Taşan tablo klavyeyle kaydırılabilsin; sığan tablo gereksiz Tab durağı olmasın. */
function tablolariDenetle() {
  document.querySelectorAll<HTMLElement>('.tablo-kaydir').forEach((el) => {
    const tasiyor = el.scrollWidth > el.clientWidth + 1
    if (tasiyor === el.hasAttribute('tabindex')) return
    if (tasiyor) {
      el.setAttribute('tabindex', '0')
      el.setAttribute('role', 'group')
      el.setAttribute('aria-label', 'Yana kayan tablo')
    } else ['tabindex', 'role', 'aria-label'].forEach((ad) => el.removeAttribute(ad))
  })
}

/** Menü grubu düğmesi Enter'ın yanında boşluk tuşuyla da çalışır. */
function menuBosluk(e: KeyboardEvent) {
  const el = e.target as HTMLElement | null
  if (e.key !== ' ' || !el?.matches?.('.VPSidebarItem > .item[role="button"]')) return
  e.preventDefault()
  el.click()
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
  Layout: defineComponent(() => {
    const { isDark } = useData()
    // Açık/koyu tema bir anda değil çapraz geçişle değişir (tarayıcı desteklemiyorsa eskisi gibi).
    provide('toggle-appearance', () => {
      const degistir = () => {
        isDark.value = !isDark.value
        return nextTick()
      }
      if (typeof document.startViewTransition !== 'function' || azHareket()) degistir()
      else document.startViewTransition(degistir)
    })
    return () => h(DefaultTheme.Layout, null, {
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
    })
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

    document.addEventListener('click', bolumeKay, true)
    document.addEventListener('keydown', menuBosluk)
    document.addEventListener('focusin', odagiIzle)
    window.addEventListener('resize', etiketleriPlanla)

    let sonYol = location.pathname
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
      if (location.pathname !== sonYol) sayfaBelirsin()
      sonYol = location.pathname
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
