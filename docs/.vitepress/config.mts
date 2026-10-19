import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type DefaultTheme } from 'vitepress'
import { DERSLER, VIZE_SON_UNITE, iki, type Ders } from './dersler'

const DOCS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const uniteVar = (slug: string, n: number) => fs.existsSync(path.join(DOCS, slug, `${iki(n)}.md`))

/**
 * Sidebar dosya sisteminden üretilir: yazılmış ünite linklenir, yazılmamış olan "hazırlanıyor" görünür.
 * Bağlantı metni tek başına anlamlı olsun diye "3. Ünite: Başlık" biçimindedir (ekran okuyucu bağlantı listesi).
 */
function dersSidebar(d: Ders): DefaultTheme.SidebarItem[] {
  const oge = (baslik: string, i: number): DefaultTheme.SidebarItem =>
    uniteVar(d.slug, i + 1)
      ? { text: `${i + 1}. Ünite: ${baslik}`, link: `/${d.slug}/${iki(i + 1)}` }
      : { text: `${i + 1}. Ünite: ${baslik} (hazırlanıyor)` }
  return [
    { text: d.ad, link: `/${d.slug}/` },
    {
      text: `Vize konuları (1–${VIZE_SON_UNITE})`,
      collapsed: false,
      items: d.uniteler.slice(0, VIZE_SON_UNITE).map((b, i) => oge(b, i)),
    },
    {
      text: `Final ek konuları (${VIZE_SON_UNITE + 1}–14)`,
      collapsed: false,
      items: d.uniteler.slice(VIZE_SON_UNITE).map((b, i) => oge(b, i + VIZE_SON_UNITE)),
    },
    {
      text: 'Çalışma araçları',
      items: [
        { text: 'Deneme sınavı', link: '/deneme' },
        { text: 'Tekrar listesi', link: '/tekrar' },
        { text: 'Bilgi kartları', link: '/kartlar' },
      ],
    },
  ]
}

const genelSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Dersler', items: DERSLER.map((d) => ({ text: d.ad, link: `/${d.slug}/` })) },
  {
    text: 'Çalışma araçları',
    items: [
      { text: 'Deneme sınavı', link: '/deneme' },
      { text: 'Tekrar listesi', link: '/tekrar' },
      { text: 'Bilgi kartları', link: '/kartlar' },
      { text: 'Hakkında', link: '/hakkinda' },
    ],
  },
]

export default defineConfig({
  lang: 'tr-TR',
  title: 'HİT 3 Güz',
  titleTemplate: ':title | HİT 3 Güz',
  description:
    'AUZEF Halkla İlişkiler ve Tanıtım 3. sınıf güz dersleri için gönüllü, gayriresmî çalışma rehberi: sade özetler, sorular, deneme sınavları.',
  base: process.env.BASE_PATH || '/',
  outDir: process.env.VP_OUT || undefined,
  cacheDir: process.env.VP_CACHE || undefined,
  cleanUrls: true,
  lastUpdated: false,
  head: [['meta', { name: 'theme-color', content: '#2f6f62' }]],
  markdown: {
    breaks: false,
    config(md) {
      // Başlık yanındaki kalıcı bağlantının ekran okuyucu etiketi Türkçe olsun ("Permalink to" yerine).
      md.core.ruler.push('tr_baslik_baglantisi', (state) => {
        for (const t of state.tokens) {
          if (t.type !== 'inline' || !t.children) continue
          const metin = t.children
            .filter((c) => c.type === 'text' || c.type === 'code_inline')
            .map((c) => c.content)
            .join('')
            .trim()
          for (const c of t.children) {
            if (c.type === 'link_open' && (c.attrGet('class') || '').includes('header-anchor')) {
              c.attrSet('aria-label', `${metin} başlığına bağlantı`)
            }
          }
        }
      })
    },
  },
  /**
   * Sekme başlığı ekran okuyucunun sayfa açılınca ilk okuduğu şeydir; ünite sayfalarında ders ve ünite
   * numarası da yer alır: "İkna 3. Ünite: İknada Hedef Kitle … | HİT 3 Güz".
   */
  transformPageData(pageData) {
    const fm = pageData.frontmatter
    if (fm.layout === 'home') {
      pageData.titleTemplate = false
      return
    }
    const ders = typeof fm.ders === 'string' ? DERSLER.find((d) => d.slug === fm.ders) : undefined
    const unite = Number(fm.unite)
    if (ders && Number.isInteger(unite) && unite > 0) {
      const ad = (fm.title as string | undefined) || ders.uniteler[unite - 1] || ''
      pageData.title = `${ders.kisa} ${unite}. Ünite: ${ad}`
    }
  },
  themeConfig: {
    nav: [
      { text: 'Dersler', items: DERSLER.map((d) => ({ text: d.ad, link: `/${d.slug}/` })) },
      { text: 'Deneme sınavı', link: '/deneme' },
      { text: 'Tekrar listesi', link: '/tekrar' },
      { text: 'Kartlar', link: '/kartlar' },
      { text: 'Hakkında', link: '/hakkinda' },
    ],
    sidebar: {
      ...Object.fromEntries(DERSLER.map((d) => [`/${d.slug}/`, dersSidebar(d)])),
      '/': genelSidebar,
    },
    skipToContentLabel: 'İçeriğe geç',
    outline: { level: [2, 3], label: 'Bu sayfada' },
    docFooter: { prev: 'Önceki', next: 'Sonraki' },
    darkModeSwitchLabel: 'Görünüm',
    lightModeSwitchTitle: 'Açık temaya geç',
    darkModeSwitchTitle: 'Koyu temaya geç',
    sidebarMenuLabel: 'Menü',
    returnToTopLabel: 'Başa dön',
    langMenuLabel: 'Dil',
    lastUpdated: { text: 'Son güncelleme' },
    externalLinkIcon: true,
    notFound: {
      title: 'SAYFA BULUNAMADI',
      quote: 'Aradığın sayfa taşınmış ya da henüz hazırlanmamış olabilir.',
      linkLabel: 'Ana sayfaya dön',
      linkText: 'Ana sayfa',
    },
    footer: {
      message:
        'Gönüllü ve gayriresmî bir çalışma sitesidir; İstanbul Üniversitesi veya AUZEF ile bağlantısı yoktur. Resmî kaynak dersin e-kitabıdır.',
    },
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          options: {
            // Türkçe harfleri katla: "iletisim" yazan "iletişim"i, "IKNA" yazan "ikna"yı bulsun.
            processTerm: (term: string) =>
              term
                .toLocaleLowerCase('tr')
                .replace(/ı/g, 'i')
                .replace(/ş/g, 's')
                .replace(/ğ/g, 'g')
                .replace(/ç/g, 'c')
                .replace(/ö/g, 'o')
                .replace(/ü/g, 'u')
                .normalize('NFD')
                .replace(/[̀-ͯ]/g, ''),
          },
        },
        translations: {
          button: { buttonText: 'Ara', buttonAriaLabel: 'Sitede ara' },
          modal: {
            displayDetails: 'Ayrıntılı liste',
            resetButtonTitle: 'Aramayı temizle',
            backButtonTitle: 'Aramayı kapat',
            noResultsText: 'Sonuç bulunamadı',
            footer: {
              selectText: 'seç',
              selectKeyAriaLabel: 'Enter tuşu',
              navigateText: 'gezin',
              navigateUpKeyAriaLabel: 'Yukarı ok tuşu',
              navigateDownKeyAriaLabel: 'Aşağı ok tuşu',
              closeText: 'kapat',
              closeKeyAriaLabel: 'Escape tuşu',
            },
          },
        },
      },
    },
  },
})
