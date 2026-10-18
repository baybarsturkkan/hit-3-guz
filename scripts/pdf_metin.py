"""Kaynak PDF'lerden ünite ünite düz metin çıkarır.

Çıktı yalnızca kaynaklar/_metin/<ders>/ altına yazılır (gitignore'lu, asla yayınlanmaz).

Kullanım:
  python scripts/pdf_metin.py --aday ikna     # ünite başlangıcı olabilecek satırları listeler
  python scripts/pdf_metin.py                 # scripts/uniteler.json'a göre tüm dersleri böler
  python scripts/pdf_metin.py tv kurumsal     # sadece seçilen dersler
"""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
KAYNAK = KOK / "kaynaklar"
CIKTI = KAYNAK / "_metin"
AYAR = Path(__file__).resolve().parent / "uniteler.json"

POPPLER_VARSAYILAN = r"C:\Program Files\Release-26.09.0-0\poppler-26.09.0\Library\bin"

# Chrome çıktısı e-kitaplarda ve İkna kitabında her sayfada tekrar eden satırlar
GURULTU = [
    re.compile(r"^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$"),
    re.compile(r"^Ders : .* - eKitap$"),
    re.compile(r"^about:blank$"),
    re.compile(r"^\d+/\d+$"),
    re.compile(r"^[IVXLC]+$"),
    re.compile(r"^\d{1,3}$"),
    re.compile(r"^İKNA TEORİLERİ VE RETORİK$"),
]


def pdftotext_yolu() -> str:
    for aday in (os.environ.get("POPPLER_BIN"), POPPLER_VARSAYILAN):
        if aday and (Path(aday) / "pdftotext.exe").exists():
            return str(Path(aday) / "pdftotext.exe")
    bulunan = shutil.which("pdftotext")
    if bulunan:
        return bulunan
    sys.exit("pdftotext bulunamadı: POPPLER_BIN ortam değişkenini poppler bin klasörüne ayarla.")


def sayfalar(pdf: Path) -> list[str]:
    cikti = subprocess.run(
        [pdftotext_yolu(), "-q", "-enc", "UTF-8", str(pdf), "-"],
        capture_output=True, check=True,
    ).stdout.decode("utf-8", errors="replace")
    return cikti.split("\f")


def temizle(sayfa: str) -> str:
    satirlar = []
    for satir in sayfa.splitlines():
        s = satir.strip()
        if any(g.match(s) for g in GURULTU):
            continue
        satirlar.append(s)
    metin = "\n".join(satirlar)
    return re.sub(r"\n{3,}", "\n\n", metin).strip()


def pdf_bul(desen: str) -> Path:
    for pdf in KAYNAK.glob("*.pdf"):
        if desen in pdf.name:
            return pdf
    sys.exit(f"PDF bulunamadı: {desen}")


def aday_listele(ders: str, ayar: dict) -> None:
    pdf = pdf_bul(ayar[ders]["pdf"])
    for no, sayfa in enumerate(sayfalar(pdf), start=1):
        for satir in temizle(sayfa).splitlines()[:6]:
            if re.match(r"^\d{1,2}\.\s+\S", satir) and not re.match(r"^\d{1,2}\.\d", satir):
                print(f"s{no:>3}: {satir}")


def satirlar(tum: list[str]) -> list[tuple[int, str]]:
    """Tüm belge (sayfa_no, satır) listesi olarak; her sayfanın başına işaret satırı konur."""
    sonuc = []
    for no, sayfa in enumerate(tum, start=1):
        sonuc.append((no, f"=== SAYFA {no} ==="))
        sonuc.extend((no, s) for s in sayfa.splitlines())
    return sonuc


def baslangic_bul(satir: list[tuple[int, str]], d: dict) -> list[int]:
    """Her ünitenin başladığı satır: öncekinden sonra `ara` önekiyle başlayan ilk satır.

    Chrome çıktısı e-kitaplarda üniteler sayfa ortasında başlar; bu yüzden satır düzeyinde bölünür.
    """
    sonuc = []
    i = next(k for k, (no, _) in enumerate(satir) if no >= d.get("ilk_sayfa", 1))
    for no, u in enumerate(d["uniteler"], start=1):
        ara = u.get("ara") or f"{no}. {u['baslik'][:12]}"
        while i < len(satir) and not satir[i][1].startswith(ara):
            i += 1
        if i >= len(satir):
            sys.exit(f"Ünite {no} başlangıcı bulunamadı: {ara!r}")
        sonuc.append(i)
        i += 1
    return sonuc


def bol(ders: str, ayar: dict) -> None:
    d = ayar[ders]
    pdf = pdf_bul(d["pdf"])
    tum = [temizle(s) for s in sayfalar(pdf)]
    while tum and not tum[-1]:
        tum.pop()
    satir = satirlar(tum)
    hedef = CIKTI / ders
    hedef.mkdir(parents=True, exist_ok=True)
    sinir = baslangic_bul(satir, d) + [len(satir)]
    ozet = []
    for i, u in enumerate(d["uniteler"]):
        parca = satir[sinir[i]:sinir[i + 1]]
        ilk, son = parca[0][0], parca[-1][0]
        govde = [s for _, s in parca]
        if not govde[0].startswith("=== SAYFA"):
            govde.insert(0, f"=== SAYFA {ilk} ===")
        metin = f"# {i + 1}. {u['baslik']}\n\n" + re.sub(r"\n{3,}", "\n\n", "\n".join(govde)).strip() + "\n"
        (hedef / f"u{i + 1:02d}.txt").write_text(metin, encoding="utf-8")
        ozet.append({"unite": i + 1, "baslik": u["baslik"], "sayfalar": [ilk, son],
                     "karakter": len(metin), "ilk_satir": parca[0][1][:70]})
    (hedef / "uniteler.json").write_text(json.dumps(ozet, ensure_ascii=False, indent=2), encoding="utf-8")
    toplam = sum(o["karakter"] for o in ozet)
    print(f"{ders}: {len(ozet)} ünite, {toplam:,} karakter -> {hedef.relative_to(KOK)}")
    for o in ozet:
        print(f"  {o['unite']:>2}. s{o['sayfalar'][0]}-{o['sayfalar'][1]} {o['karakter']:>7,}  {o['ilk_satir']}")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    ayar = json.loads(AYAR.read_text(encoding="utf-8"))
    args = sys.argv[1:]
    if args and args[0] == "--aday":
        aday_listele(args[1], ayar)
        return
    for ders in args or ayar.keys():
        bol(ders, ayar)


if __name__ == "__main__":
    main()
