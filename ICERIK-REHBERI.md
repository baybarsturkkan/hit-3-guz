# İçerik Rehberi

Bu dosya ünite içeriğinin **nasıl** yazılacağını anlatır. Çiğnenmez kurallar [CLAUDE.md](CLAUDE.md)'de, genel plan [PLAN.md](PLAN.md)'de. Biçim için referans: `docs/tv/` (pilot ders).

## Okur kim, amaç ne?
AUZEF'te uzaktan okuyan, çoğu çalışan, sınava kısa sürede hazırlanmak isteyen öğrenci. Amaç: e-kitabı okumadan da **vize/finalde çıkabilecek her bilgiyi** anlaşılır biçimde öğrenmek. AUZEF sınavları 5 şıklı çoktan seçmelidir ve büyük ölçüde e-kitaptaki tanım, sınıflandırma, isim ve tarihleri sorar.

## Bir ünite nasıl yazılır (sırayla)
1. `kaynaklar/_metin/<ders>/uNN.txt` dosyasını **baştan sona** oku (uzunsa parça parça, ama hepsini). `=== SAYFA n ===` satırları PDF sayfa numarasıdır.
2. Okurken bir **kapsam listesi** çıkar (kendine, dosyaya değil): alt başlıklar; tanımlanan her kavram; her sınıflandırma/tür/ögeler listesi; her sayılı liste; her "X'e göre…" / kişi–kuram–eser eşleşmesi; tarih, sayı, kurum adları; kaynağın "Bölüm Özeti"/"Bu Bölümde Ne Öğrendik" ve ünite sonu soruları.
3. Bir paragraf tablo, şekil ya da görsel anlatıyorsa ve metin anlamsızsa sayfayı görüntüle:
   `& "C:\Program Files\Release-26.09.0-0\poppler-26.09.0\Library\bin\pdftoppm.exe" -f N -l N -r 80 -png "<pdf>" "<scratchpad>\sayfa"` ve PNG'yi oku. Görseli siteye koyma; bilgisini metne/tabloya aktar.
4. `docs/<ders>/NN.md` ve `docs/<ders>/data/uNN.json` dosyalarını yaz (şablonlar aşağıda).
5. **Kapsam karşılaştırması:** 2. adımdaki listenin her maddesi özette var mı? Yoksa ekle. Ünite sonu sorularının sınadığı her bilgi soru havuzunda var mı? Yoksa soru ekle.
6. `npm run kontrol -- <ders>` çalıştır; hataları düzelt, "birebir aynı ifade" uyarılarını yeniden yaz (zorunlu terim ve kısa ünlü alıntılar hariç).

## Üslup
- **Sade Türkçe**, "sen" diliyle değil nötr anlatımla; kısa cümleler (çoğu 20 kelimenin altında). Akademik kalıpları çöz: "…mevcudiyeti söz konusudur" → "…vardır".
- Terimleri **koru ve kalın yaz**; kitabın kullandığı terim neyse o (sınavda o geçer). Yabancı karşılık varsa parantezde: **Sahnelenmiş gerçeklik (staged reality)**.
- Kişi adları kitaptaki yazımla; eser/yıl varsa yaz. "Kim ne dedi" bilgisini mutlaka kişiyle eşleştir.
- Paragraf yerine madde ve tablo tercih et; 3+ ögeli karşılaştırma → tablo.
- Kendi cümlelerimizle yaz. Kaynaktan cümle kopyalama; zorunlu tanımı bile yeniden kur. Çok bilinen kısa alıntı (bir cümle) tırnakla ve sahibiyle verilebilir.
- Kitaptaki "Uygulama Soruları", "Öneri", "Okuma Parçası" gibi ek kısımlar sınav içeriği taşıyorsa özete kat; taşımıyorsa atla.
- Kitapta olmayan bilgi ekleme. Örnek eklemek serbest, ama "Örnek:" diye işaretle ve kısa tut.
- Uzunluk: kaynağın kabaca **%20–25**'i bir yönlendirmedir, kural değildir. Asıl kural kapsamdır; yoğun ünitede oran yükselebilir, tekrar dolu ünitede düşebilir.

## Ünite sayfası şablonu (`docs/<ders>/NN.md`)
```md
---
title: "Ünite başlığı (dersler.json'daki ile aynı)"
ders: tv
unite: 3
sinav: vize          # 1–7: vize, 8–14: final
---

# 3. Ünite başlığı

## Bu ünitede
- 3–5 öğrenme hedefi ("… nedir, … nasıl ayrılır")

## Kısaca
3–5 cümlelik özün özü. Sınavdan 5 dakika önce okunacak paragraf.

## Kitabın 1. alt başlığı (kendi sözlerimizle)
Kısa paragraflar, maddeler, tablolar.

::: tip Sınav için önemli
- **Kavram**: tek cümlelik tanım.
- **X'e göre** … üç ögeden oluşur: a, b, c.
:::

## Kitabın 2. alt başlığı
…

## Karıştırılan kavramlar
- **A ile B farkı:** …

## Anahtar kavramlar
| Kavram | Kısaca |
|---|---|
| … | … |

<UniteSorulari id="tv-03" />

<BilgiKartlari id="tv-03" />

<CalistimButonu id="tv-03" />
```
Kurallar:
- H2 başlıkları kitabın alt başlıklarını izler (birleştirilebilir ama hiçbiri kaybolmaz). Zorunlu H2'ler: `Bu ünitede`, `Kısaca`, `Karıştırılan kavramlar`, `Anahtar kavramlar`.
- **"Sınav için önemli" kutusu:** başlık satırı tam olarak `::: tip Sınav için önemli`. Her madde **tek bir sınanabilir bilgi**, `- ` ile başlar, tek satırdır. Kutu numarası sayfadaki sırasıdır (1, 2, 3…), madde numarası kutu içindeki sırasıdır → "2.3" = 2. kutunun 3. maddesi. Her ana bölümde en az bir kutu olsun.
- **Yasak:** `{{`, `}}`, HTML etiketi gibi görünen `<Kelime` (sadece şablondaki üç bileşen ve `br, sup, sub, kbd, mark, small` serbest). "küçüktür" anlamında `<` gerekiyorsa boşluklu yaz: `a < b`.
- Görsel yok; dış link yok (resmî site linkleri hariç).

## Veri dosyası şablonu (`docs/<ders>/data/uNN.json`)
```json
{
  "unite": 3,
  "kartlar": [
    { "on": "Prime time nedir?", "arka": "Televizyonda en çok izlenen saat dilimi (ana yayın kuşağı)." }
  ],
  "sorular": [
    {
      "id": "tv-03-01",
      "soru": "Aşağıdakilerden hangisi … değildir?",
      "secenekler": ["…", "…", "…", "…", "…"],
      "cevap": 2,
      "aciklama": "Doğru cevap C: … Diğer şıklar … olduğu için yanlıştır.",
      "onemli": ["1.2"]
    }
  ]
}
```
### Sorular
- **Her "Sınav için önemli" maddesi en az bir soruyla sınanır** ve soru `onemli` alanında o maddeyi gösterir. Bir soru birden fazla maddeyi sınayabilir (`["1.2", "1.3"]`). Kutu dışındaki önemli bilgiler için de soru yazılabilir (`onemli` boş/yok).
- Sayı: en az 10; kutu maddeleri ne gerektiriyorsa o kadar (20–30 olabilir).
- **Ünite sonu soruları** (varsa): sınadıkları bilginin hepsi havuza girer. Soru kökünü ve şıkları yeniden yaz, şık sırasını değiştir; kitabın sorusunu birebir koyma.
- AUZEF tarzı: tanım ("… aşağıdakilerden hangisidir?"), olumsuz kök ("… hangisi **değildir**?" — olumsuz kelimeyi `**…**` ile kalın yaz), eşleştirme ("Hangisi X kuramcısına aittir?"), "I, II, III" öncüllü sorular (öncülleri `\n` ile alt satıra al), boşluk doldurma.
- Soru, şık, açıklama ve kart metinlerinde yalnızca `**kalın**` ve `\n` (yeni satır) biçimi çalışır; başka Markdown/HTML kullanma.
- 5 şık; çeldiriciler aynı türden ve makul olsun (hepsi kuramcı adı, hepsi kavram…). "Hepsi/Hiçbiri" seyrek kullan.
- `cevap` 0–4 (0 = A). Doğru şıkların konumunu üniteye dengeli dağıt.
- `aciklama`: doğru cevabın neden doğru olduğu + gerekirse en güçlü çeldiricinin neden yanlış olduğu; 1–3 cümle.
- **id**: `<ders>-<ünite2>-<sıra2>` (ör. `tv-03-07`). Bir kez verilen id **asla** değişmez, başka soruya verilmez. Soru silinirse numarası boş kalır; yeni soru en büyük numaranın bir fazlasını alır.

### Bilgi kartları
- 8–15 kart; ön yüz kısa kavram/soru, arka yüz 1–2 cümle. Anahtar kavramlar tablosu ve kutu maddeleri iyi kaynaktır.

## Kontrol ve build
- `npm run kontrol -- <ders>`: şema, bölümler, kutu–soru kapsaması, id'ler, yasak işaretler, kaynakla birebir aynı ifadeler.
- İzole build (paralel oturumlar birbirini ezmesin):
  `$env:VP_OUT="<scratchpad>\dist"; $env:VP_CACHE="<scratchpad>\cache"; npm run build`
- Önizleme sadece ana oturumda yapılır.
