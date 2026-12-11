"""
Build register.jsonl for batch 01.

One-off scaffolding script. Not part of the production app. Produces JSONL
records conforming to research/schema.md. Evidence tiers assigned per policy:
- VERIFIED: own-website evidence directly supporting classification + attrs
- INDICATION: trade-association member listing confirming sector presence,
  with per-record classification "unknown" (association listing does not
  state role).
- UNVERIFIED: search-engine snippet only (none included in batch 01).

Province mapping uses the city-to-province assignment conventional for Central
Java (Jepara, Semarang, Kudus, Demak, Kendal, Salatiga, Temanggung, Batang,
Rembang, Tegal), West Java (Cirebon, Weru), and Jakarta (Jakarta).
"""

from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
REGISTER = HERE / "register.jsonl"

DATE = "2026-12-11"

CITY_TO_PROVINCE = {
    "SEMARANG": "Central Java",
    "JEPARA": "Central Java",
    "KUDUS": "Central Java",
    "DEMAK": "Central Java",
    "KENDAL": "Central Java",
    "SALATIGA": "Central Java",
    "TEMANGGUNG": "Central Java",
    "BATANG": "Central Java",
    "REMBANG": "Central Java",
    "TEGAL": "Central Java",
    "JAKARTA": "DKI Jakarta",
    "CIREBON": "West Java",
}

HIMKI_SMG_URL = "http://www.himkismg.or.id/anggota/"
HIMKI_JPR_URL = "https://himkijepararaya.org/anggota-himki/"

# --- VERIFIED own-website records --------------------------------------------

verified: list[dict] = [
    {
        "id": "cand_01_0001",
        "name": "CV. Mekar Asih Rotan",
        "classification": "manufacturer",
        "classification_evidence": (
            "Own-website About page describes in-house production of rattan "
            "furniture with stated workforce of 165, factory area 12,000 m2, "
            "production capacity 50-60 containers/month."
        ),
        "industry": "rattan_bamboo",
        "sub_industry": "natural and synthetic rattan furniture, basketware, decorative lighting",
        "products": [
            "natural rattan furniture",
            "synthetic rattan furniture",
            "basket ware",
            "mirrors",
            "pendant lamps",
        ],
        "province": "West Java",
        "city": "Cirebon",
        "district": "Plumbon",
        "website": "https://mekarasihrotan.id/",
        "website_status": "live",
        "sources": [
            {
                "url": "https://mekarasihrotan.id/about-us/",
                "source_type": "own_website",
                "date_accessed": DATE,
                "claim_supported": (
                    "trading name CV. Mekar Asih Rotan; year established 1988; "
                    "address Yudistira Street No.91, Karangasem Village, Plumbon, "
                    "Cirebon, West Java 45155; products natural+synthetic rattan "
                    "furniture, basket ware, mirrors, pendant lamps; workforce 165; "
                    "export capacity 30-40 containers (40 HC) per month."
                ),
            }
        ],
        "evidence_tier": "VERIFIED",
        "duplicate_of": None,
        "notes": (
            "Workforce, factory area, and export capacity are self-reported on the "
            "company's own About page. No third-party corroboration attempted in "
            "batch 01. Year established 1988 self-stated."
        ),
        "research_date": DATE,
        "last_checked_date": DATE,
    },
    {
        "id": "cand_01_0002",
        "name": "PT Wirasindo Santakarya",
        "name_alternates": ["Cirebon Rattan"],
        "classification": "manufacturer",
        "classification_evidence": (
            "Own-website About page describes in-house manufacturing with stated "
            "export capacity of 7 x 40HC containers per month and 4,500 m2 "
            "warehouse. Self-stated certifications FSC, BSCI, SVLK."
        ),
        "industry": "rattan_bamboo",
        "sub_industry": "natural and synthetic rattan furniture, wood-and-rattan furniture, kids' furniture",
        "products": [
            "natural rattan furniture",
            "synthetic rattan furniture",
            "wood-and-rattan furniture",
            "kids' furniture",
            "decorative lighting",
            "handcrafted home accessories",
        ],
        "province": "West Java",
        "city": "Cirebon",
        "district": "Weru",
        "website": "https://www.cirebonrattan.com/",
        "website_status": "live",
        "sources": [
            {
                "url": "https://www.cirebonrattan.com/about-us/",
                "source_type": "own_website",
                "date_accessed": DATE,
                "claim_supported": (
                    "legal entity PT Wirasindo Santakarya trading as Cirebon Rattan; "
                    "year established 1993; address Jl. Kisabalanang No. 46, Desa "
                    "Kertasari, Weru, Cirebon 45154, West Java; export capacity "
                    "7 x 40HC containers/month; certifications claimed FSC, BSCI, "
                    "SVLK."
                ),
            }
        ],
        "evidence_tier": "VERIFIED",
        "duplicate_of": None,
        "notes": (
            "FSC, BSCI, SVLK certifications are self-stated on the company's own "
            "site; independent verification against the FSC public database, BSCI "
            "disclosure, and SILK/SVLK Indonesian registry was NOT performed in "
            "batch 01 and is pending."
        ),
        "research_date": DATE,
        "last_checked_date": DATE,
    },
]

# --- HIMKI Semarang Raya (INDICATION, classification unknown) ---------------

HIMKI_SMG_RAW = """ANUGRAH TIMBERS|none|SALATIGA
PT. APP TIMBER|PT|KENDAL
PT. CASA JAVA FURNITURE|PT|SEMARANG
PT. CHANTIQUE INTI DECOR|PT|DEMAK
PT. COUNTRY FORM FURNITURE|PT|SEMARANG
CV. DECORUS|CV|TEMANGGUNG
PT. DEVONSIRE INDO UTAMA|PT|SEMARANG
PT. DEVONSHIRE TUNGGALINDO|PT|SEMARANG
CV. DIJAWA ABADI|CV|SEMARANG
PT. EASTWIND MANDIRI|PT|SEMARANG
PT. FAR EAST SEATING|PT|SEMARANG
PT. HARTCO UTAMA|PT|SEMARANG
PT. INIZIO|PT|KENDAL
CV. L'AMBIANCE|CV|SALATIGA
CV. MADERO|CV|SEMARANG
PT. MAMAGREEN|PT|SEMARANG
CV. MEBEL INTERNASIONAL|CV|SEMARANG
CV. MERCU UTAMA|CV|SEMARANG
CV. QIRANA|CV|SEMARANG
PT. SAN-YU|PT|SEMARANG
PT. SEMERU KARYA BUANA|PT|SEMARANG
PT. SURYA JAWA SEMPURNA|PT|SEMARANG
PT. JATI|PT|SEMARANG
PT. KUDOS ISTANA FURNITURE|PT|KUDUS
PT. WOODPOINT INDONESIA|PT|SEMARANG
PT. BUANA INTERGLOBAL|PT|SEMARANG
PT. PACIFIC FURNITURE|PT|SEMARANG
CV. SARANA JATI PERKASA|CV|SEMARANG
TJAKIL FURNITURE|none|SEMARANG
PT. TRANS NATIONAL GROUP|PT|SEMARANG
CV. PADMA INDORAYA|CV|SEMARANG
CV. ALBAFURINDO|CV|KENDAL
PT. EBAKO NUSANTARA|PT|SEMARANG
CV. VINA ARYA|CV|SEMARANG
PERMATA FURNI|none|SEMARANG
PT. GLOBAL HOME SOLUTION|PT|KENDAL
PT. KUDUS KARYA PRIMA|PT|KUDUS
PT. HARRISON N GIL|PT|SEMARANG
CV. SURYA JAVA FURNINDO|CV|SEMARANG
ICP ( Ina Culture Production )|none|SEMARANG
FURNIWELL CALISTAPRIMA DESIGN|none|SEMARANG
CV. BAKU FURNITURE|CV|SEMARANG
CV. JOVIRO INDOJAYA|CV|SEMARANG
PT. ADI KENCANA AGUNG JAYA|PT|JAKARTA
PT. JANSEN|PT|SEMARANG
PT. KONGO INDONESIA|PT|SEMARANG
PT. TAT WAI|PT|KENDAL
PT. CHIARA ALLEGRA LIVING|PT|SEMARANG
PT. ASTA GATRA CESARA|PT|SEMARANG
PT. KURNIA JATI UTAMA INDONESIA|PT|SEMARANG
PT. SANGO CERAMICS INDONESIA|PT|SEMARANG
PT. INAX INTERNATIONAL|PT|SEMARANG
CV. CITRA KASIH|CV|TEMANGGUNG
DHARMA CIPTA KARYA|none|REMBANG
CV. GREEN RIVERINA|CV|
CV. RODA JATI|CV|SEMARANG
PT. PANCAWIRA MUSTIKA|PT|SEMARANG
PT. MAZUVO INDO|PT|SEMARANG
CV. NATHANIA JATI LANCAR PRATAMA|CV|SEMARANG
JATINDO UKIR|none|SEMARANG
PT. RIMBA PROFIL|PT|BATANG
CV. RMC MONOCOAT INDONESIA|CV|SEMARANG
PT. AST|PT|SEMARANG
CV. GRIYA CHUSION|CV|SEMARANG
PT. ALIZETTI|PT|SALATIGA
CV. PUNCAK JAYA SEJATI ARISTO CRAFT|CV|JEPARA
CV. TIMUR SEJAHTERA|CV|SEMARANG
PT. INDO DESIGN FURNITURE|PT|SALATIGA
CV. CITRA JEPARA|CV|
CV. DUA MUSIM|CV|SEMARANG
PT. INTERCHARIS INDONESIA|PT|SEMARANG
PT. EURO DESIGN|PT|SEMARANG
PT. MARATEA|PT|SEMARANG
PT. PINAKO|PT|SEMARANG
CV. SILVA FURNITURE|CV|SEMARANG
CV. DISA INTERIOR|CV|SEMARANG
PT. JAYA ABADI PERKASA|PT|SEMARANG
CV. KAWADIRA|CV|SEMARANG
CV. JAGO TUMBUH BERSAMA|CV|KUDUS
KALPATARU USAHA SEJAHTERA|none|SEMARANG
GLOBAL FURNIKA MANDIRI|none|SEMARANG
RAJAWALI PERKASA FURNITURE|none|
LANGIT GRAFIKA|none|SEMARANG
SURYA BANGKIT CEMERLANG|none|DEMAK
BENGOK CRAFT|none|SEMARANG
SAS KREASINDO UTAMA|none|TEGAL
FURNITURE CRAFT INTERIOR DESIGN|none|
MULTAY INTERNATIONAL INDONESIA|none|DEMAK
RUBIO MONOCOAT Indonesia|none|SEMARANG
GONDES Indonesia|none|SEMARANG
RUMAH MASA DEPAN|none|KENDAL
RIZ FURNITURE|none|SEMARANG
BJO FURFACE|none|BATANG
MAJATI|none|SEMARANG
WOODEXINDO|none|SEMARANG
OCEANCO|none|SEMARANG
NATURAL|none|REMBANG
PENTA NUSA BAHAGIA|none|
PT. BOGOWONTO PRIMALARAS|PT|SEMARANG"""


def _title_city(c: str) -> str:
    return c.title() if c else ""


def himki_record(idx: int, name: str, prefix: str, city: str, chapter: str, chapter_url: str) -> dict:
    province = CITY_TO_PROVINCE.get(city, None) if city else None
    rec: dict = {
        "id": f"cand_01_{idx:04d}",
        "name": name,
        "classification": "unknown",
        "classification_evidence": (
            f"Appears on HIMKI ({chapter}) member directory page. HIMKI is "
            "Himpunan Industri Mebel dan Kerajinan Indonesia (Indonesian "
            "Furniture and Craft Industry Association); association name implies "
            "industry/manufacturing orientation but directory page does not "
            "state each member's role (manufacturer vs trader vs service)."
        ),
        "industry": "furniture",
        "association_membership": [
            {
                "association": f"HIMKI ({chapter})",
                "membership_url": chapter_url,
            }
        ],
        "sources": [
            {
                "url": chapter_url,
                "source_type": "trade_association",
                "date_accessed": DATE,
                "claim_supported": (
                    "name appears on HIMKI chapter member list"
                    + (f"; city {city.title()}" if city else "")
                    + (f"; legal prefix {prefix}" if prefix and prefix != "none" else "")
                ),
            }
        ],
        "website_status": "unknown",
        "evidence_tier": "INDICATION",
        "duplicate_of": None,
        "notes": (
            "Not independently cross-checked against own-website or government "
            "registry in batch 01. Classification remains 'unknown' until a "
            "primary source (own website, OSS filing, SVLK registry) confirms "
            "manufacturer/trader/distributor status."
        ),
        "research_date": DATE,
        "last_checked_date": DATE,
    }
    if city:
        rec["city"] = _title_city(city)
    if province:
        rec["province"] = province
    return rec


records: list[dict] = list(verified)
seq = 3

for line in HIMKI_SMG_RAW.strip().splitlines():
    name, prefix, city = (line.split("|") + ["", "", ""])[:3]
    records.append(
        himki_record(
            seq, name.strip(), prefix.strip(), city.strip(),
            chapter="Semarang Raya chapter",
            chapter_url=HIMKI_SMG_URL,
        )
    )
    seq += 1

# --- HIMKI Jepara Raya (INDICATION, classification unknown) ------------------

HIMKI_JPR_RAW = """CV. Hasibuan Designs Furniture|CV
CV. Karya Exindo Prima|CV
CV. Aulia Jati Indofurni|CV
CV. Mandiri Abadi|CV
PT. Chakra Naga Furniture|PT
CV. Jepara Asia Mas Furniture (JAMF)|CV
PT. Buana Multi Pratama|PT
PT. Asia Concept|PT
Tsabit Gallery|none
PT. Mandiri Bangun Nusantara|PT
UD. Vista Home Deco & Furniture|UD
Tri Ganesha Furniture|none
PT. Javafurni Exporindo Abadi|PT
PT. Gabe International|PT
PT. Epos Modern Indonesia|PT
PT. Cambium Furni Industry|PT
I Hozz Studio Design|none
PT. Kota Jati Furindo|PT
CV. Kina Citratama|CV
CV. Sahabat Furniture Indonesia|CV
CV. Aldona Furniture|CV
UD. Kharisma Jati|UD
Antiques Indonesia Furniture (ANINDO)|none
CV. Bagaskara Galih Perkasa|CV
CV. Kayindo|CV
PT. Kobeks|PT
Sipra Furniture|none
UD. Putra Wahyu Antique|UD
CV. Bale Living|CV
PT. Talenta Java Design|PT
PT. Century Furnishing Industry|PT
Galeri Garuda|none
Zamroni Wood Craft|none
CV. Java Teak Indo|CV
ASJ Furniture|none
CV. EFM Indonesia|CV
Pipo Artfurni|none
AP Woods|none
Buana Marmer|none
Juragan Furniture|none
CV. MR. Furniture Gallery|CV
Chair House|none
CV. Urban Salvation Indonesia|CV
CV. Libio Furniture|CV
Jeparadeas|none
PT. Trade Fair Indonesia|PT
PT. APAKABAR|PT
PT. Urecel Jepara Indonesia|PT
CV. Kala Concept|CV
PT. IFFAH|PT
PT. Casateka Indonesia|PT
PT. Empire Nusantara International|PT
PT. OSV MAJU BERSAMA|PT
CV. MOBELINDO SYAILENDRA KASTARA|CV
CV. SUN TEAK GARDEN|CV
CV. DAWOOD INDONESIA JAYA|CV
CV. MORE THAN TEAK INTERNATIONAL|CV
PT. MAIORA KRIYA ABADI|PT
PT. LESLIE ARCHI SELECTION|PT
PT. DIAN ADI FURNI JEPARA|PT
JAYA MAKMUR ABADI|none
SOLID TEAK FURNITURE|none
HOME FURNIART|none
KREASIAN ANTIQUE FURNITURE|none
PT. BUMI KARYA ABIMANA|PT
GRIYA UKIR CENTER|none
PT. JEPARA NIAGA SEMESTA|PT
DELANGGU CRAFT & FURNITURE|none
CV. JEPARA WOOD FURNITURE|CV
Pongge Antik|none
CV. DEWI ANTIQUE|CV
SUNGGING MANDIRI|none
CV. RQ INTERWOOD|CV
TNS BERKAH ILAHI|none
PT. PRONTO ARREDAMENTI INDONESIA|PT
CV. SALIM SUKSES SARANA|CV
CV. SUN ALLIANCE|CV
RAHADIAN GALLERY|none
CV. ANUGRAH DJEPARA JATI|CV
PT. SCHIRRU LIVING INDONESIA|PT
CV. RUANG INSPIRASI INDONESIA (DECORUNIC)|CV
PT. INDONESIA QUALITY FOCUS|PT
PT. GENCO FURNITURE INDONESIA|PT
CV. RAZZAQ BERKAH MULIA|CV
PT. INDOCASA|PT
PT. FURNINDO INTENATIONAL|PT
PT. PRODECO WOOD INDONESIA|PT
PT. HUT EXPERT INTERNATIONAL|PT
PT. CEDAR HOME STORE|PT
CV. MEBEL JATI JEPARA|CV
CV. JATI HOME INDONESIA|CV
PT. INDOEXIM INTERNATIONAL|PT
PT. MEGATREND MULIA|PT
UD. ERSA ABADI|UD
UD. SIJO|UD
PT. CITRA JATI JEPARA|PT
UD. SUARWOOD CONCEPT|UD
CV. ALBAB FURNITURE|CV
PT. SINAR PERKASA WOOD|PT
UD. JAWUL SUAR|UD
CV. ARJUNA JATI FURNITURE|CV
CV. LOA MEUBLE|CV
PT. STAR INDO GREEN|PT
JAHA Furniture|none
ELM WOOD INDONESIA|none
CV. AGRAPRANA FURNITURE|CV
PT. EUROINDO JAYA|PT
CV. QUALITEAK|CV
CV. CAMBIUM FURNITURE|CV
CV. BERKAH JAYA|CV
CV. MEUBLELAND INDONESIA|CV
PT. GRAHA ADITYA|PT
UD. VICTORIA ART INTERIOR|UD
CV. MAHKOTA MULYO MANUNGGAL|CV
PT. KARYA ANUGERAH GEMILANG|PT
PIONER FURNITURE|none
CV. AIRLANGGA UTAMA INTERNASIONAL|CV
CV. ALLSEASONS FURNITURE|CV
UD. ZEEVA FURN & CRAFT|UD
PT. ZAKRA KABIR|PT
UD. YASIRA|UD
UD. WOODISKAYU|UD
WIRASWASTA MUDA FURNITURE|none
WARNA JEPARA GROUP|none
WALI FURNITURE|none
WAHANA KAYU SUKSES|none
VIVA FURNITURE|none
VIA EKSPORT|none
VERANNDA JAWA MEBEL|none
CV. VEDA SABRINA|CV
CV. VANESSA|CV
UKIRAN MEBEL JEPARA|none
UKIR JEPARA|none
CV. UKIR JAYA PUTRA MEBEL|CV
CV. TROPICALIA|CV
CV. TOP MEBEL FURNITURE|CV
TONY MEBEL|none
TOKO GAZEBO|none
TOKO FURNITURE JEPARA|none
PT. TIPOTA|PT
TERATAI|none
PT. TEAK 123|PT
TATAH ANTIK|none
CV. TASYA FURNITURE|CV
TAS'AN FURNITURE JEPARA|none
PT. TAMARA DANIELLE INTERIORS|PT
CV. SYMETRIC DESIGN INDONESIA|CV
SYARIFHANA FURNITURE|none
UD. SURYA PUTRA ART|UD
SURYA KARYA FURNITURE|none
CV. SUNTEAK ALLIANCE|CV
SULTAN FURNITURE INDONESIA|none
PT. SUKSES SEMPURNA FURNINDO|PT
SRIWIJAYA FURNITURE JEPARA|none
CV. SRIKANDI RATU|CV
SM. JATI|none
SINAR FURNITURE JEPARA|none
SETIA FURNITURE|none
SENI MEBEL|none
SEMBADA MEBEL JEPARA|none
SANJAYA FURNITURE|none
SANFURNI RAYA FURNITURE|none
CV. SAMBA JATI MULIA|CV
UD. SAKTI FURNITURE|UD
SAFITRI JATI|none
RUMAH MEBEL JEPARA|none
RUMAH JEPARA FURNITURE|none
RUMAH JATI JEPARA|none
ROYAL FURNITURE|none
CV. ROTAN JEPARA|CV
ROHMAH JATI FURNITURE|none
PT. RITZ GALLERY|PT
RIMBA LESTARTI|none
CV. REPUBLIC FURNITURE JEPARA|CV
PT. RENE KLASIK INDO|PT
PT. RECIFE|PT
CV. Re-Born|CV
RAISA HOUSE INDONESIA|none
RAHMAT JATI FURNITURE|none
RAHMA DEWI FURNITURE|none
RAHAYU JATI PUTRA|none
UD. RADIANT SURYATAMA|UD
PUTRA TUNGGAL FURNITURE|none
UD. PUTRA NOOR MANDIRI|UD
PUTRA JATI JEPARA|none
CV. PURI JEPARA|CV
PRIMA JATI FURNITURE|none
PT. PRESIDENT FURNITURE|PT
CV. PRAMA PUTRA MAJU ABADI|CV
CV. POSTEAK FURNITURE|CV
PT. PIJAR SUKMA|PT
PESONA MEBEL JEPARA|none
PESONA MEBEL BAHARI JEPARA|none
PERMANA MEBEL|none
CV. PELATHUK FURNITURE|CV
CV. ORCHARD COLLECTION|CV
OMAH MEBEL|none
PT. OCTO|PT
CV. NUSANTARA PRIMA|CV
NUGROHO JATI FURNITURE|none
NOVA JATI FURNITURE|none
CV. NOBILITA INDONESIA|CV
UD. NIZA MEBEL JEPARA|UD
NISA FURNITURE|none
CV. NAZA ART FURNITURE|CV
NAGA FURNITURE|none
MURY FURNITURE|none
UD. MULTI USAHA RAYA|UD
MULTI JAYA FURNITURE|none
MULIA TUNGGAL|none
MITRA FURNITURE JEPARA|none
UD. Mitra Abadi|UD
PT. MENARA KARYA UNGGUL|PT
MEKAR JAYA MEBEL JEPARA|none
UD. MEBELKOE|UD
MEBELISA DESIGN|none
MEBEL MANDIRI|none
MEBEL KAMAL|none
MEBEL JEPARA UKIR|none
CV. MEBEL JEPARA SHOP|CV
MEBEL JEPARA MULYO|none
MEBEL JEPARA JAYA|none
MEBEL JEPARA JATI|none
MEBEL JEPARA INDONESIA|none
MEBEL JATI JEPARA|none
MEBEL JATI|none
UD. MEBEL JATI|UD
UD. MEBEL ELEGANT|UD
MEBEL APIK JEPARA|none
UD. MEBEL ANAK|UD
PT. MAXIM INDOWOOD|PT
MAXHAVELAR ART|none
PT. MARLENY|PT
UD. MANUNGGAL|UD
CV. MAKMUR FURNITURE|CV
CV. MAJAWANA|CV
MAHONI MEBEL|none
CV. MAHOGANY CRAFTER|CV
CV. MAHKOTA MEUBEL|CV
CV. MAHAGANY CRAFTER FURNITURE|CV
UD. MAESTRO ANTIQUE|UD
PT. MACAN KURUNG|PT
LUVIANA FURNITURE|none
LUTFI FURNITURE|none
LOTUS|none
PT. LINGGAR JATI MULIA ABADI|PT
CV. LINANGKUNG|CV
LIFE STYLE FURNITURE|none
LESTARI EXPORT FURNITURE|none
LANGON JATI|none
CV. KUSMIN ANTIEK|CV
UD. KIOS MEBEL JEPARA|UD
KIDIN FURNITURE|none
UD. KID-DIAN FURNITURE|UD
PT. KEYAKI INDAH ANUGRAH|PT
PT. KENT GROTKJAER INTERNATIONAL|PT
CV. KENCANA JATI|CV
KENCANA FURNITURE JEPARA|none
KEDAI MEBEL|none
KASMINDO JEPARA|none
CV. KASIH IBU FURNITURE|CV
CV. KARYA PRIBOEMI JEPARA|CV
CV. KARTINI FURNITURE|CV
CV. KAMTUMI|CV
CV. Kalingga Keling Jati|CV
CV. KAISAR REPRO FURNI|CV
KAGUNA FURNIHOME|none
CV. K.A|CV
JIWANI JATI|none
JG CORPORATE|none
JEPARA VICTORY STEEL|none
JEPARA MEBEL UKIR|none
JEPARA MEBEL FURNITURE|none
JEPARA KREASI FURNITURE|none
JEPARA HOUSE FURNITURE|none
JEPARA GLOBAL FURNITURE|none
JEPARA GARDEN FURNITURE|none
JEPARA FURNINDO|none
JEPARA FURNIMART|none
JEPARA FURNI STORE|none
JEPARA DIRECT|none
CV. JEPARA DESIGN 99|CV
CV. JEPARA CRAFTERS FURNITURE|CV
JEPARA CENTRAL FURNITURE|none
JEPARA CARVER|none
CV. JEPARA ART FURNICRAFT|CV
JEPARA APIK FURNITURE|none
UD. JEGOODS MEBEL STUDIO|UD
PT. JAYA INDAH FURNITURE|PT
JAYA ABADI FURNITURE|none
CV. JAWA TROPIKA|CV
UD. JAVA DECORATION|UD
JATIKA FURNITURE|none
JATIBAGUS FURNITURE|none
JATI PRIIBUMI|none
UD. JATI MURNI|UD
UD. JATI MAKMUR|UD
UD. JATI LANCAR|UD
UD. JATI JEPARA MEBEL|UD
JATI JEPARA|none
PT. JARBIS INDONESIA|PT
UD. JANGKAR NAVY FURNITURE|UD
INTACT ANTIQUE|none
PT. INDOFRANCE ABADI|PT
PT. INDO ROYAL FURNITURE|PT
INDO JATI FURNITURE|none
CV. INDO GARDEN TEAK FURNITURE|CV
CV. INDO ANTIKA|CV
INDAH JATI|none
PT. INDAH DESAIN|PT
IDEA JATI FURNITURE|none
IBRAHIMEUBEL|none
IBNUAKIB FURNITURE|none
CV. HUTAN KAYU FURNITURE|CV
PT. HUTAN BUMI RAYA|PT
HOME FURNITURE JEPARA|none
HIDAYAH JATI JEPARA|none
HASTA JEPARA FURNITURE|none
HASAN FURNITURE|none
UD. HARAPAN KITA|UD
CV. HANSA ASRTISTIKA|CV
GUITAR CARVING|none
GRIYA MEBEL|none
CV. GRIYA FIKA FURNITURE|CV
CV. GRAHA INDAH|CV
GOOD WOOD INTERIOR|none
CV. GILANG PERMATA|CV
GALERI FUNITURE JEPARA|none
GAJAH SUNGGING CARVING|none
CV. GADING MAKMUR|CV
PT. FURNIWELL SINAR JAYA|PT
FURNITURE KUALITAS JEPARA|none
FURNITURE KAYU MINIMALIS|none
FURNITURE JATI INDONESIA|none
UD. FURNITURE INDAH JEPARA|UD
PT. FURNITURE DIRECT|PT
FURNITURE CENTRAL JAVA|none
FURNITURE ANTIK JEPARA|none
PT. FURNESSE|PT
FAZA MEBEL FURNITURE|none
UD. FATMA PUTRA|UD
FATHONI MEBEL JEPARA|none
FANELLA FURNITURE|none
FAJAR INDAH FURNITURE|none
FAJAR FURNITURE|none
FAIZIN MEBEL|none
PT. EZY INVESMENT|PT
PT. EPOK|PT
ENTHUSIASTEAK|none
ELIA MEBEL JEPARA|none
EDI INTERIOR FURNITURE|none
DUTA KALTEK|none
CV. DUTA JEPARA|CV
CV. DUA PUTRI|CV
CV. DUA PUTRA|CV
CV. DUA MUSIM|CV
DIMA FURNITURE|none
DIJAWA ABADI|none
DIAN ABADI FURNITURE|none
PT. DEWI KRANJI NUSA CITRATAMA|PT
CV. DEWATA CLASSIC|CV
DENNY MEBEL|none
DEKA FURNITURE|none
DARMA MEBELJEPARA|none
Dari Hutan Home Interior|none
DAFA FURNITURE|none
CV. BARCA INTERNATIONAL INDONESIA|CV
CV. CLASSIC FURNITURE|CV
CITRA MEBEL|none
CV. CITRA MANDIRI|CV
CITRA JEPARA|none
CV. CITRA BUANA|CV
CIPTA NUANSA NUSANTARA|none
UD. CIPTA KREASINDO (CIKREISS)|UD
CIPTA ANTIQUE|none
PT. CHIA JIAN INDONESIA|PT
CHANTEAK FURNITURE JEPARA|none
CENDANA FURNITURE|none
CARVED FURNI|none
CALORMAN|none
CAHAYA MEUBEL FURNITURE|none
BINA ANTIEK|none
BERKAH MAHOGANI|none
UD. BERKAH JATI FURNITURE|UD
BERKAH GUSTI|none
UD. BALIETTE HOME FURNISHING|UD
AZIS MEBEL JEPARA|none
AURA MUSTIKA FURNITURE|none
CV. AURA LIVING|CV
CV. ATLANTIS|CV
PT. ASIA METROPOLIS|PT
CV. ARTISTIC JAYA MANDIRI|CV
PT. ARTANTIQUE|PT
ARTA MANDIRI FUNITURE|none
ART CLASSIC INDONESIA|none
ARKA MEBEL|none
ARI MEBEL JEPARA|none
APRILIA FURNITURE|none
UD. ANTIKA|UD
UD. ANTGECO INDO|UD
PT. ANTEK JAYA EXIM|PT
UD. ANTEAK PRATAMA|UD
AGIOS JATI FURNITURE|none
CV. ANGGRAINI INTERNATIONAL TRADING|CV
ANEKA MEUBEL|none
ANEKA FURNITURE JEPARA|none
CV. AMAZIA|CV
ALIM JEPARA FURNITURE|none
ALIF FURNITURE|none
CV. ALIANCE INTERNATIONAL|CV
CV. ALAM ASRI PENGHIBUR BERSINAR|CV
UD. AGUST FURNITURE|UD
AGR Indonesia|none
CV. ACCENT HOUSE|CV
MANUNGGAL|none
CV. ARIRANG INSPIRATIONS|CV
CV. ROTAN JEPARA|CV
UD. RAHMAT JATI FURNITURE|UD
CV. MUTIARA JEPARA INDOFURNI|CV
CV. KREASIAN ANTIQUE FURNITURE|CV
CV. JAVANESIA TEAKINDO|CV
CV. ZYTH CAHLIA INDONESIA|CV
UD. EUNICE ART JEPARA|UD"""

# Dedup within Jepara block (two entries appear twice on the association page)
_seen = set()
for line in HIMKI_JPR_RAW.strip().splitlines():
    name, prefix = (line.split("|") + ["", ""])[:2]
    key = name.strip().lower()
    if key in _seen:
        continue
    _seen.add(key)
    rec = himki_record(
        seq, name.strip(), prefix.strip(), "JEPARA",
        chapter="Jepara Raya chapter",
        chapter_url=HIMKI_JPR_URL,
    )
    records.append(rec)
    seq += 1


# --- Write register ---------------------------------------------------------

with REGISTER.open("w", encoding="utf-8") as f:
    for rec in records:
        f.write(json.dumps(rec, ensure_ascii=False, separators=(",", ":")) + "\n")


# --- Coverage summary --------------------------------------------------------

coverage = {
    "last_updated": DATE,
    "total_candidates": len(records),
    "by_province": {},
    "by_industry": {},
    "by_province_industry": {},
    "by_evidence_tier": {
        "VERIFIED": 0,
        "INDICATION": 0,
        "ESTIMATE": 0,
        "UNVERIFIED": 0,
        "UNKNOWN": 0,
    },
    "by_classification": {},
    "by_city_top10": {},
}

city_counter: dict[str, int] = {}
for r in records:
    tier = r.get("evidence_tier", "UNKNOWN")
    coverage["by_evidence_tier"][tier] += 1

    prov = r.get("province", "unknown")
    coverage["by_province"][prov] = coverage["by_province"].get(prov, 0) + 1

    ind = r.get("industry", "unknown")
    coverage["by_industry"][ind] = coverage["by_industry"].get(ind, 0) + 1

    key = f"{prov}|{ind}"
    coverage["by_province_industry"][key] = coverage["by_province_industry"].get(key, 0) + 1

    cls = r.get("classification", "unknown")
    coverage["by_classification"][cls] = coverage["by_classification"].get(cls, 0) + 1

    city = r.get("city")
    if city:
        city_counter[city] = city_counter.get(city, 0) + 1

top10 = sorted(city_counter.items(), key=lambda kv: (-kv[1], kv[0]))[:10]
coverage["by_city_top10"] = {c: n for c, n in top10}

(HERE / "coverage.json").write_text(json.dumps(coverage, ensure_ascii=False, indent=2), encoding="utf-8")

print(f"Wrote {len(records)} records to register.jsonl")
print(json.dumps(coverage, ensure_ascii=False, indent=2))
