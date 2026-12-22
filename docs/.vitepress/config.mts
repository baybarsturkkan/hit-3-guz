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
    // ":*" gibi noktalama dizileri emojiye dönüşmesin ("üç türlüdür**:** …").
    emoji: { shortcuts: {} },
    config(md) {
      // CommonMark, tırnak ya da ayraçla biten kalın ifadeye bitişik eki tanımaz: **"anlamak"**tır yıldızlarıyla
      // görünürdü. "**" için yalnız boşluğa bakılır: ardında boşluk yoksa açar, önünde boşluk yoksa kapatır.
      const tara = md.inline.State.prototype.scanDelims
      md.inline.State.prototype.scanDelims = function (start: number, canSplitWord: boolean) {
        const s = tara.call(this, start, canSplitWord)
        if (this.src[start] !== '*' || s.length !== 2) return s
        const bosluk = (i: number) => i < 0 || i >= this.posMax || /\s/.test(this.src[i])
        return { ...s, can_open: !bosluk(start + 2), can_close: !bosluk(start - 1) }
      }
      // Başlık yanındaki "#" yalnız fareyle kullanılan bir kısayol: başlık iki kez okunmasın, Tab sırasına
      // girmesin (aynı bağlantılar "Bu sayfada" listesinde var). Dış bağlantının yeni sekmede açıldığı okunur.
      md.core.ruler.push('tr_baglantilar', (state) => {
        for (const t of state.tokens) {
          if (t.type !== 'inline' || !t.children) continue
          let dis = false
          t.children = t.children.flatMap((c) => {
            if (c.type === 'link_open') {
              if ((c.attrGet('class') || '').includes('header-anchor')) {
                c.attrs = (c.attrs ?? []).filter(([ad]) => ad !== 'aria-label')
                c.attrSet('aria-hidden', 'true')
                c.attrSet('tabindex', '-1')
              }
              dis = /^https?:/.test(String(c.attrGet('href')))
            } else if (c.type === 'link_close' && dis) {
              dis = false
              const not = new state.Token('html_inline', '', 0)
              not.content = '<span class="sr-only"> (yeni sekmede açılır)</span>'
              return [not, c]
            }
            return [c]
          })
        }
      })
      // Sol üst köşesi boş tablolar iki yönlüdür: boş köşe başlık sayılmaz, ilk sütun satır başlığı olur.
      md.core.ruler.push('tr_tablo_basliklari', (state) => {
        const ts = state.tokens
        let ikiYonlu = false
        let govde = false
        ts.forEach((t, i) => {
          if (t.type === 'table_open') ikiYonlu = govde = false
          else if (t.type === 'tbody_open') govde = true
          else if (t.type === 'th_open' && !ts[i + 1].content.trim()) {
            t.tag = ts[i + 2].tag = 'td'
            if (ts[i - 1].type === 'tr_open') ikiYonlu = true
          } else if (t.type === 'td_open' && govde && ikiYonlu && ts[i - 1].type === 'tr_open') {
            t.tag = ts[i + 2].tag = 'th'
            t.attrSet('scope', 'row')
          }
        })
      })
      // Dar ekranda tablo değil sarmalayıcı kayar: display:block tablo yapısını Safari/VoiceOver'da bozuyor.
      md.renderer.rules.table_open = () => '<div class="tablo-kaydir"><table>\n'
      md.renderer.rules.table_close = () => '</table></div>\n'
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
      linkText: 'Ana sayfaya dön',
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
          button: { buttonText: 'Ara', buttonAriaLabel: 'Ara' },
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
