# HİT 3 Güz Çalışma Sitesi — çiğnenmez kurallar

Tam plan: [PLAN.md](PLAN.md) · İçerik yazım kuralları: [ICERIK-REHBERI.md](ICERIK-REHBERI.md) · Referans ders: `docs/tv/`

## Kaynaklar
- `kaynaklar/` (PDF'ler ve `kaynaklar/_metin/` çıkarılmış metinler) **asla** commit edilmez, `docs/` altına toplu kopyalanmaz, olduğu gibi yayınlanmaz (istisna: çıkmış ve ünite sonu soruları birebir yayımlanabilir).
- Şimdilik: Evren (`mcp__evren__*`) güvenli servis kabul edilir; kaynak metinler yalnızca Evren'e gönderilebilir, başka hiçbir servise gönderilmez.
- Site gönüllü ve gayriresmîdir: İÜ/AUZEF logosu, resmî görünüm veya "resmî" iddiası yok.

## Paralel oturumlar
- Her oturum **yalnızca** brifinde verilen dosyalara dokunur: `docs/<ders>/NN.md` ve `docs/<ders>/data/uNN.json` (ders `index.md`'si sadece 1–7 oturumunda).
- Paylaşılan dosyalar değiştirilmez: `docs/.vitepress/**`, `docs/*.md`, `scripts/**`, `package.json`, `CLAUDE.md`, `PLAN.md`, `ICERIK-REHBERI.md`. Gerekirse ana oturuma bildir.
- Oturumlar commit/push yapmaz, `npm install` çalıştırmaz, başka dersin dosyasını açıp düzeltmez.

## İçerik
- Kaynak metin `kaynaklar/_metin/<ders>/uNN.txt` dosyasından **ünite ünite ve baştan sona** okunur; atlama, göz gezdirme yok.
- **Kapsam kuralı:** kaynaktaki her tanım, sınıflandırma, sayılı liste ve "kim ne dedi" bilgisi özette yer alır; her alt başlık karşılanır. Uzunluk oranı sadece kabaca yönlendirmedir.
- Her `::: tip Sınav için önemli` kutusundaki **her madde en az bir soruyla** sınanır (`onemli: ["kutu.madde"]`). Soru sayısı gerektiği kadar artar (en az 10).
- Ünite sonu sorularının sınadığı bilgi havuza girer; kök ve şıklar birebir alınabilir.
- Soru id'leri (`<ders>-NN-MM`) **asla** yeniden numaralanmaz veya başka soruya verilmez; yeni soru sona eklenir.
- Markdown'da `{{`, `}}` ve çıplak `<` kullanılmaz (Vue derlemesini bozar).
- Cevap anahtarı (resmî, derleme ya da kitabın kendi anahtarı) kitapla çelişirse **kitap esas alınır**; açıklamada not düşülür.
- Çıkmış soru havuzu `docs/<ders>/data/cikmis.json` yalnızca ana oturumda düzenlenir; id'ler (`<ders>-cikmis-NNN`) sabittir. Güncel e-kitapta olmayan konu `guncel: false` ile işaretlenir, silinmez.

## Bitirmeden önce
1. `npm run kontrol -- <ders>` hatasız.
2. İzole build: `$env:VP_OUT="<scratchpad>\dist"; $env:VP_CACHE="<scratchpad>\cache"; npm run build`
3. Her ünite için kaynağın başlık/kavram listesiyle kapsam karşılaştırması yapıldı.

## Ortam
- Windows + PowerShell. Poppler PATH'te değil: `C:\Program Files\Release-26.09.0-0\poppler-26.09.0\Library\bin` (veya `POPPLER_BIN`).
- Ders slug'ları: `ikna`, `imaj`, `kurumsal`, `saglik`, `tv`, `yazim`. Vize = ünite 1–7, final = 1–14.
