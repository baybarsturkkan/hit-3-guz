# HİT 3. Sınıf Güz — Ders Çalışma Sitesi (plan)

## Bağlam
AUZEF Halkla İlişkiler ve Tanıtım 3. sınıf güz öğrencileri için ücretsiz, gönüllü, gayriresmî bir çalışma sitesi. 6 dersin e-kitapları (~1000 sayfa) akademik dilden sadeleştirilip ünite ünite özetlenecek; amaç vize (%30, ünite 1–7) ve finali (%70, ünite 1–14) geçirmek. Kaynak PDF'ler `kaynaklar/` içinde (zaten `.gitignore`'da); hiçbir zaman commit edilmez, yayınlanmaz, siteye kopyalanmaz.

Tespitler:
- Klasör boş (sadece `.gitignore` + `kaynaklar/`). Kurulu: Node 24, Python 3.15 (+pypdf), git 2.56, poppler 26.09 — **poppler PATH'te değil**: `C:\Program Files\Release-26.09.0-0\poppler-26.09.0\Library\bin` (script bu yolu/`POPPLER_BIN` env'ini kullanır).
- `pdftotext` 6 PDF'te de düzgün Türkçe metin veriyor. Metin hacmi: İmaj 713K karakter, Yazım 678K, İkna 506K, Sağlık 353K, Kurumsal 299K, TV 143K (toplam ~2,7M karakter).
- TV Analizi 40 sayfa ama tam: 14 ünite, 14 "Bölüm Özeti" (sayfalar yoğun). İçindekiler e-kitapta var (ör. "1. Televizyon Nedir?") → ünite başlıkları e-kitaptan alınır; EBS listeleri sadece yedek.
- Chrome çıktısı PDF'lerde her sayfada tekrar eden satırlar var (tarih-saat, "Ders : … - eKitap", "about:blank", "n/40") → temizlenecek. İkna kitabında ünite sonu soruları var.

Seçimler: VitePress + GitHub Pages; özet+kavramlar, ünite soruları, vize/final denemesi, bilgi kartları+ilerleme, **tekrar listesi** (yanlışlar otomatik eklenir, art arda 2 doğruda çıkar, ders bazında veya karışık tekrar testi); dersler ayrı oturumlarda.

## Yapı
```
CLAUDE.md               ≤40 satır, sadece çiğnenmez kurallar + PLAN.md bağlantısı
PLAN.md                 bu planın tamamı
ICERIK-REHBERI.md       ayrıntılı içerik yazım kuralları (docs/ dışında → yayınlanmaz)
package.json            vitepress 1.6.x, gray-matter (dev)
.gitignore              kaynaklar/, node_modules/, docs/.vitepress/{dist,cache}/, *.pdf
scripts/pdf_metin.py    PDF → kaynaklar/_metin/<ders>/uNN.txt + uniteler.json (gitignore'lu)
scripts/kontrol.mjs     içerik doğrulayıcı: `npm run kontrol [-- <ders>]`
.github/workflows/deploy.yml   kontrol + build + GitHub Pages (BASE_PATH = /<repo-adı>/)
docs/
  index.md  deneme.md  tekrar.md  kartlar.md  hakkinda.md
  <ders>/index.md, 01.md … 14.md, data/u01.json … u14.json
  .vitepress/config.mts   tr dil, yerel arama (Türkçe çeviriler), sidebar
  .vitepress/dersler.ts   6 ders: slug, ad, kısa ad (tek paylaşılan meta)
  .vitepress/theme/       index.ts, custom.css, store.ts, components/*.vue
```
Ders slug'ları: `ikna`, `imaj`, `kurumsal`, `saglik`, `tv`, `yazim`.

- **Sidebar dosya sisteminden üretilir** (`config.mts` her `docs/<ders>/NN.md` frontmatter'ını okur; Vize/Final grupları) → paralel oturumlar paylaşılan dosyaya dokunmaz.
- `config.mts`: `base: process.env.BASE_PATH ?? '/'`; `outDir`/`cacheDir` env (`VP_OUT`, `VP_CACHE`) ile değiştirilebilir → oturumlar birbirini ezmeden build alır.
- Footer + `hakkinda.md`: "Gönüllü ve gayriresmî; İÜ/AUZEF ile bağlantısı yok; resmî kaynak e-kitaptır." Logo yok; resmî sitelere sadece link.

## Ünite sayfası (`docs/<ders>/NN.md`)
Frontmatter: `title`, `ders`, `unite`, `sinav: vize|final`. Bölümler:
1. **Bu ünitede** – 3–5 öğrenme hedefi
2. **Kısaca** – 3–5 cümlelik özün özü
3. **Sade özet** – kitabın alt başlıklarını izleyen H2/H3'ler; kısa paragraf, madde, karşılaştırma tabloları (kuram–kuramcı–ana fikir)
4. `::: tip Sınav için önemli` kutuları – her madde tek bir sınanabilir bilgi (tanım, sınıflandırma, "kim ne dedi", tarih/sayı)
5. **Karıştırılan kavramlar**
6. **Anahtar kavramlar** tablosu
7. `<UniteSorulari id="ikna-01" />`, `<BilgiKartlari id="ikna-01" />`, `<CalistimButonu id="ikna-01" />`

**Kapsam kuralı (asıl kural):** kaynaktaki her tanım, her sınıflandırma, her sayılı liste ve her "kim ne dedi" bilgisi özette yer alır; ayrıca her alt başlık karşılanır. Ünite bitince kaynağın başlık/kavram listesiyle karşılaştırılır. Uzunluk için ~%20–25 sadece kabaca yönlendirme; yoğun ünitede oran yükselebilir. Sade, öğrenci diliyle, kendi cümlelerimizle; kaynaktan paragraf veya görsel birebir alınmaz.

**Sorular** (`data/uNN.json`): `{ unite, kartlar:[{on,arka}], sorular:[{id:"ikna-01-03", soru, secenekler[5], cevap:0-4, aciklama, onemli:["2.3"]}] }`
- **Her "Sınav için önemli" kutusundaki her madde en az bir soruyla sınanır.** `onemli` alanı "kutu.madde" numarasıdır; `kontrol.mjs` her maddenin en az bir soruya bağlı olduğunu denetler. Bu yüzden soru sayısı sabit değil (alt sınır 10, gerektiği kadar artar).
- Ünite sonu soruları kullanılır: sınadıkları bilginin hepsi soru havuzuna girer; soru kökü ve şıklar birebir alınabilir.
- 5 şık (A–E), AUZEF tarzı ("hangisi değildir" dahil), açıklama zorunlu, doğru şık konumları dengeli, 8–15 bilgi kartı. Soru id'leri **asla yeniden numaralanmaz** (tekrar listesi bunlara bağlı).
- Markdown'da `{{ }}` ve çıplak `<` yok (Vue derlemesini bozar).

## Etkileşim bileşenleri (`theme/components/`; durum `store.ts` → localStorage, hepsi try/catch, depolama yoksa da çalışır; anahtar öneki `hit3:`)
- **UniteSorulari**: tek tek cevapla → anında doğru/yanlış + açıklama; skor kaydedilir.
- **DenemeSinavi** (`deneme.md`): ders seç, Vize (1–7) / Final (1–14), soru sayısı (vars. 20), isteğe bağlı süre; sonda puan, yanlışların açıklaması, geçmiş.
- **TekrarListesi** (`tekrar.md`): her yerdeki yanlış → listeye eklenir/seri sıfırlanır; listedeki soruya doğru → seri+1, **seri 2'de çıkar**. Ders bazında sayılar; ders seçerek veya karışık tekrar testi.
- **BilgiKartlari** (ünite içi + `kartlar.md` ders/ünite filtreli deste): çevir, "biliyorum / tekrar".
- **İlerleme**: "çalıştım" işaretleri, ünite en iyi skorları; ana sayfa ve ders sayfasında ilerleme çubuğu.
- Soru/kart verisi `import.meta.glob` ile lazy yüklenir. Yerel arama Türkçe arayüzlü; mümkünse ı/i, ş/s… katlaması.

## Uygulama sırası
**Bu oturumda**
1. `PLAN.md` (bu planın tamamı) ve `CLAUDE.md` (≤40 satır: kaynakların asla commit/yayın edilmemesi; oturumların sadece kendi `docs/<ders>/**` dosyalarına dokunması, paylaşılan dosyalara dokunmaması; ünite ünite tam okuma; kapsam kuralı; her önemli madde ≥1 soru; birebir kopya yok; soru id'leri sabit; `{{ }}` yasak; bitirmeden `npm run kontrol -- <ders>` + izole build; oturumlar commit etmez; gayriresmî/logo yok; `PLAN.md` ve `ICERIK-REHBERI.md` bağlantıları).
2. İskelet: package.json, VitePress config/tema/bileşenler/store, sayfalar, workflow, `.gitignore`; `git init` + yerel ilk commit (`git status`'ta `kaynaklar/` görünmediği doğrulanır).
3. `scripts/pdf_metin.py`: `pdftotext` ile sayfa sayfa çıkar, tekrar eden üst/alt bilgileri at, İçindekiler'e göre ünite sınırlarını bul → `kaynaklar/_metin/<ders>/uNN.txt` + `uniteler.json`. 6 ders için çalıştır, gözle doğrula. Tablo/şekil şüphesinde `pdftoppm` ile sayfa PNG'si alınıp görselden okunur (İmaj'da 131 görsel var).
4. `ICERIK-REHBERI.md` + `scripts/kontrol.mjs` (14 ünite + frontmatter, JSON şeması, 5 şık, cevap 0–4, benzersiz id, açıklama dolu, **her önemli maddenin bir soruya bağlı olması**, şık dağılımı, `docs/` altında PDF/`kaynaklar` izi olmaması).
5. **Pilot ders: TV Analizi** burada tamamen yazılır; yerel önizlemede gösterilir → **format/üslup onayın alınır.**

**Onaydan sonra – ayrı oturumlar (sen istediğin için doğrudan başlatılır, aynı klasörde, worktree yok):** büyük dersler ikiye bölünür ki her oturum ~7 üniteyle temiz bağlamda kalsın:
İkna 1–7, İkna 8–14, İmaj 1–7, İmaj 8–14, Yazım 1–7, Yazım 8–14, Kurumsal 1–14, Sağlık 1–14 (8 oturum). Her brif: ders slug'ı + ünite aralığı, `kaynaklar/_metin/<ders>/` yolu, `CLAUDE.md`/`ICERIK-REHBERI.md`, referans `docs/tv/`; sadece kendi ünite dosyalarına (`docs/<ders>/NN.md`, `data/uNN.json`; ders `index.md`'si 1–7 oturumunda) dokunur; her ünite sonunda kapsam kontrolü; bitince `npm run kontrol -- <ders>` ve izole build.

**Son entegrasyon (bu oturumda):** oturum çıktılarının kontrolü, her dersten rastgele ünitelerin kaynakla karşılaştırılması, tam `npm run kontrol` + `npm run build`, commit.

## Doğrulama
- `npm run kontrol` hatasız; `npm run build` başarılı.
- `npm run docs:dev` → yerleşik tarayıcıda masaüstü + mobil (375px): sidebar, arama (Türkçe kelime), ünite soruları, deneme (vize havuzu sadece 1–7), tekrar listesi (yanlış → eklenir; 2 ardışık doğru → çıkar; ders filtresi + karışık test), kartlar, ilerleme, yenilemede kalıcılık, karanlık mod.
- `dist/` ve `git ls-files` içinde PDF veya kaynak metin olmadığı kontrol edilir.

## Yayın
GitHub'da public repo açarsın; remote ekleme ve push'u senin onayınla yaparım (ya da komutları veririm). Repo Settings → Pages → Source: **GitHub Actions**. Workflow her push'ta kontrol + derleme yapıp `https://<kullanıcı>.github.io/<repo>/` adresine yayınlar.

---

# Durum (2026-10-18)

## Yapılanlar
- **İskelet** (commit `b050ac9`): VitePress sitesi, bileşenler (ünite soruları, deneme, tekrar listesi, kartlar, ilerleme), Türkçe katlamalı arama, `scripts/pdf_metin.py` (ünite sınırı satır düzeyinde bulunur), `scripts/kontrol.mjs`, GitHub Pages workflow'u, `CLAUDE.md`, `ICERIK-REHBERI.md`.
- **Pilot ders TV Analizi:** 14 ünite, 365 soru, 182 kart; `kontrol --tam` ve build hatasız; tarayıcıda masaüstü ve 375px mobilde test edildi.
- **Çıkmış soru havuzları** (commit `760d37d`): kullanıcının eklediği 3 soru PDF'inden (Kurumsal vize, Kurumsal final/büt, İkna çıkmış).
  - `docs/ikna/data/cikmis.json`: 104 soru (82 çıkmış + 22 "Ek soru"), tüm ünitelere dağılmış, doğru şık konumu dengeli.
  - `docs/kurumsal/data/cikmis.json`: 172 soru. Yıllar arası tekrarlar birleştirildi. 116'sı güncel kitaptaki konulardan (ünite başına 6–13 soru; çıkmış soru olmayan ünitelere "Ek soru"), 56'sı eski müfredat.
  - Biçim: `id` = `<ders>-cikmis-NNN`, `sinav` (vize/final), `unite?`, `kaynak[]` (ör. "2024-25 Final" ya da "Ek soru"), `guncel?`.
  - Deneme sayfası: "Soru kaynağı" seçimi (Çıkmış — varsayılan / Ünite soruları / Karışık) ve "eski konuları da kat" onay kutusu (varsayılan açık). Vize kapsamı: ünitesi bilinen soruda ünite ≤ 7, bilinmeyende `sinav === 'vize'`.
  - Etiketler: "Ek soru"lar "Çıkmış soru" diye değil "Ek soru" diye gösterilir; incelemede "Çıktığı sınav: …" ve eski müfredat notu var.
  - `kontrol.mjs` çıkmış dosyalarının şemasını, şık dağılımını denetler (soru PDF'leriyle kopya taraması kaldırıldı).

## Kararlar ve nedenleri
- **Kurumsal e-kitabı 2025-26'da yenilenmiş.** Eski sınavlardaki konuların yaklaşık yarısı güncel metinde yok (Mintzberg, White, Goffee-Jones, konu yaşam döngüsü, Carroll, Moore-Thorson, iletişim iklimi, İPS vb.). Bu sorular silinmedi, `guncel: false` ile işaretlendi: hoca yine sorabilir ama öğrenci önceliği bilsin diye.
- **Cevap anahtarları kitaba göre düzeltildi:**
  - İkna: Freud → libido; tutumun bilişsel ögesi → düşünce; Park'ın kitle tanımı → eleştiri yeteneği olmayan topluluk; ethos iki yönlü (değerler ve güvenilirlik); "adalet" diye verilen tanım aslında sağduyu.
  - Kurumsal kitabın kendi ünite sonu anahtarı hatalı: u2 S7, u2 S8, u4 S12, u5 S9, u10 S2 (doğrusu çerçeve çatışması), u10 S3 (doğrusu gündem kurma). Açıklamalarda not düşüldü.
  - Kurumsal derlemede çelişkili iki soru (kriz yönetimi "geleceği öngörmek"; işlevsel yaklaşım–sosyal sorumluluk) havuza alınmadı. Moore-Thorson sorusu mantıklı olan "değildir" kalıbıyla yazıldı.
- **Birebir soru yasağı kaldırıldı (2026-10-19).** Çıkmış ve ünite sonu soruları birebir yayımlanabilir; `kontrol.mjs` sorular için kaynakla kopya taraması yapmaz. Havuzlar aynı gün birebir hâle çevrildi (bkz. "Soru kaynağı tasnifi").
- Sidebar dosya sisteminden üretilir; oturumlar paylaşılan dosyalara dokunmadan paralel çalışabilir.

## İçerik oturumları (2026-10-19)
- Kullanıcı pilot formatını değişiklik istemeden onayladı. 8 oturum (İkna 1–7/8–14, İmaj 1–7/8–14, Yazım 1–7/8–14, Kurumsal 1–14, Sağlık 1–14) tamamlandı → 6 ders, 84 ünite.
- Ünite soruları: İkna 532, İmaj 736, Kurumsal 362, Sağlık 503, Yazım 491, TV 365.
- Entegrasyon: tam `npm run kontrol` ve build hatasız; 84 ünitede kaynaktaki 713 alt başlık özetle karşılaştırıldı (eksik yok); `dist/` ve git'te kaynak izi yok.
- Sağlık'taki "kaynakla birebir aynı ifade" uyarıları 78'den 4'e indirildi (düz cümleler yeniden yazıldı). Kalan ~61 uyarı çoğunlukla terim listeleri.

## Soru kaynağı tasnifi (2026-10-19)
- Üç kaynak: **çıkmış** (`data/cikmis.json`, `kaynak` bir sınav adı içerir), **ünite sonu** (`uNN.json`'da `"tur":"unite-sonu"` + `"uniteSonu": kitaptaki no`), **yapay zekâ** (`"tur":"yz"` ya da alan yok; çıkmış havuzundaki "Ek soru"lar da yz). Sınıflandırma `veri.ts → soruKaynagi()`.
- Deneme sayfası "Soru kaynağı": Çıkmış · Ünite sonu · Yapay zekâ · Karışık (dolu kaynaklardan eşit pay). Derste olmayan kaynak pasif + "(bu derste yok)".
- Ünite sonu sorusu olan e-kitaplar: İkna (140, kitap içinde "Bölüm Soruları"), Kurumsal (155; u3'te yok), Sağlık (138), Yazım (140). İmaj ve TV'de çoktan seçmeli ünite sonu sorusu yok (`UNITE_SONU_OLAN`, `veri.ts`).
- **Birebir dönüşüm yapıldı:** eşlenen ünite sorularının ve çıkmış kayıtların kök/şık/cevabı kitaptaki/sınavdaki metne çevrildi; id, `onemli`, `kaynak`, `unite` korundu. Eşi olmayan ünite sonu soruları sona yeni id ile eklendi. Kitapta iki doğru şıklı, cevapsız ya da doğru/yanlış biçimli sorular birebir alınmadı; uyarlama kaldı, açıklamada not (ör. ikna-04-06, ikna-13-07, saglik-04-35; Yazım'da 16 soru).
- Kitap anahtarı metne göre düzeltilenler (açıklamada not): ikna-14-24; kurumsal-02-24, 02-29, 04-12, 05-01, 10-09, 10-04; saglik-03-17, 03-45, 11-07. Kitaptaki dizgi hatası: ikna-12-03 (B ve D şıkkı aynı → D düzeltildi).
- Çıkmış havuzları: İkna 87, Kurumsal 94 (+88 ek), İmaj 35, Sağlık 39, TV 46, Yazım 54 — hepsi birebir. Sınav anahtarı kitapla çelişen ve kitaba göre değiştirilenler: ikna-cikmis-043 (düşünce), tv-cikmis-009 (beyaz yakalılar), tv-cikmis-030. Kitapla tam örtüşmeyen ama cevabı korunanlar: kurumsal-cikmis-040, saglik-cikmis-026, tv-cikmis-002, tv-cikmis-040, yazim-cikmis-006/038/047.
- İstisna (kullanıcı kararı): yazim-cikmis-035 basın kartı — sınavın cevabı (İletişim Başkanlığı) esas; kitabın eski bilgisi (BYEGM) açıklamada not.
- Birebir kaynak ayrıştırma ve eşleme betikleri oturumun scratchpad'inde kaldı (`tasnif/`); tekrar gerekirse `kaynaklar/cikmis-sorular/*.md` ve kitap metinlerinden yeniden üretilebilir.

## 2026-27 vize soruları ve site taraması (2026-12-22)
- 6 dersin 2026-27 vize kâğıdı (6×20 soru) havuza işlendi: 74 yeni kayıt; 46 soru havuzda zaten vardı, onların `kaynak` listesine "2026-27 Vize" eklendi. TV kâğıdında aynı soru iki kez sorulmuş (S1 ve S5 → tv-cikmis-001).
- Yeni id'ler: ikna 105–122, imaj 036–050, kurumsal 183–202, saglik 040–050, tv 047–048 (047 `guncel:false`), yazim 055–062. Cevaplar kitap metniyle karşılaştırıldı, çelişki yok.
- Güncel çıkmış sayıları: İkna 105 (+17 ek), İmaj 50, Kurumsal 114 (+88 ek), Sağlık 50, TV 48, Yazım 62.
- Deneme: 40 soru sınırı kalktı. Seçenekler havuza göre 10–100 ve "Tümü (N)"; havuz ayar değiştikçe önceden yüklenir, yükleme hatasında uyarı çıkar.
- Süre artık saatten hesaplanır (arka plandaki sekmede yavaşlamaz). Olumsuz yüklem veride kalın değilse gösterimde vurgulanır (`veri.ts → soruBicimle`) ve altı çizilir. Tekrar listesindeki kaynak adları deneme sayfasıyla aynı.

## Geçişler ve arayüz düzeltmeleri (2026-12-23)
- Geçişler `custom.css` → "Geçişler" bölümünde (soru, kart, açıklama, liste) ve `theme/index.ts`te (sayfa, tema, "Bu sayfada" kaydırması). `prefers-reduced-motion` açıksa hepsi kapanır.
- Seçili çip kalın yazıyla değil çift kenarla gösterilir (yazı kalınlaşınca düğmeler kayıyordu).
- `config.mts`: ek alan kalın ifadeler (`**"x"**tır`) artık doğru işlenir, emoji kısaltmaları kapalı, boş köşeli tablolarda ilk sütun satır başlığı, tablolar `.tablo-kaydir` içinde.
- Varsayılan temanın menü, arama ve sayfa bölgesi işaretlemesi `theme/index.ts`te düzeltilir; VitePress yükseltilirse yeniden denenmeli.

## Sıradaki adımlar
1. İsteğe bağlı: kurumsal-cikmis-040'ı `guncel:false` yapmak; Kurumsal çıkmış kayıtlarına [A] (2025-26 Vize) kaynağını eklemek.
2. Site yayında (GitHub Pages, `hit-3-guz`): main'e her push kontrol + derleme + yayın çalıştırır.
