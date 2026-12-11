"""
Batch 02 scaffolding.

- Appends 25 HIMKI DIY (Yogyakarta) INDICATION records to register.jsonl
- Writes evidence-updates.jsonl (append-only amendments; register.jsonl stays
  append-only; amendments keep original row intact)
- Recomputes coverage.json taking the latest-amended tier/classification per id

Policy guardrails applied:
- No classification promoted to VERIFIED without a primary-source visit on an
  own-website that explicitly evidences manufacturing operations.
- HIMKI DIY entries stay at INDICATION even where product descriptions are
  present on the directory, because the directory is still trade-association
  metadata, not an own-site operational claim.
"""

from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
REGISTER = HERE / "register.jsonl"
AMEND = HERE / "evidence-updates.jsonl"

DATE = "2026-12-11"
HIMKI_DIY_URL = "https://www.himkidiy.org/companylists"

# --- New INDICATION records from HIMKI DIY ----------------------------------
# Products / sub_industry captured from the directory listing (richer than
# Semarang/Jepara chapters, but still trade-association-grade evidence).

DIY_ROWS = [
    ("CV AGILCRAFT INDONESIA", "CV", None, "furnicraft", ["handicrafts", "furniture"]),
    ("CV AMARTA FURNITURE", "CV", "Yogyakarta", "indoor/outdoor furniture, garden furniture", ["indoor furniture", "outdoor furniture", "garden furniture", "recycled furniture"]),
    ("CV Amartha Indotama", "CV", None, "furniture and handicraft, stone statues", ["furniture", "handicraft", "terrazzo statue", "Buddha statue"]),
    ("CV Belindo International", "CV", None, "basket and wall decor (Maeswara Basket brand)", ["baskets", "wall decor", "decorative items"]),
    ("CV Dekayu Indonesia", "CV", None, "handcrafted wooden gift and hampers", ["handcrafted wooden products", "corporate hampers", "wedding souvenirs"]),
    ("CV Estetika Indonesia", "CV", "Yogyakarta", "handicraft", ["handicraft"]),
    ("CV KATEMAS KANANTA JAYA ABADI", "CV", None, "handicraft", ["handicraft"]),
    ("CV REWO-REWO", "CV", None, "teak and recycled teak furniture (Kayu Wangi Home Living)", ["teak furniture", "recycled teak furniture"]),
    ("CV SORAJATI DHARMA BIRU", "CV", None, "contract furniture for restaurant / hotel / hospital", ["contract furniture", "restaurant furniture", "hotel furniture", "hospital furniture"]),
    ("CV T VINTAGE AND RECYCLED IRON", "CV", None, "recycled metal furniture and lighting", ["recycled metal furniture", "wall decorations", "lampshades", "tables"]),
    ("CV Woodeco Indonesia", "CV", None, "wood-waste processing, furniture, panels, pellets", ["furniture", "wood panel", "home decor", "wood pellets"]),
    ("CV. ARANA HOMEDECO", "CV", "Bantul", "natural-fibre handicraft (seagrass, banana bark)", ["seagrass products", "banana bark products"]),
    ("CV. BOROBUDUR HOME FURNITURE", "CV", None, "teak, rattan, stone furniture", ["teak furniture", "rattan furniture", "stone furniture"]),
    ("CV. Nafarrel Furniture", "CV", None, "export-oriented furniture", ["furniture"]),
    ("CV. Villo Indonesia", "CV", None, "handmade bathware from reclaimed marble and onyx", ["bathware", "reclaimed marble", "onyx"]),
    ("Estetika Indonesia", "none", None, "craft export", ["handicraft"]),
    ("JAVA VOLUME ART", "none", "Yogyakarta", "live-edge solid wood furniture", ["live edge furniture", "solid wood furniture"]),
    ("Mandiri Bamboo", "none", None, "bamboo and wood craft, lamps, home decor", ["bamboo craft", "wood craft", "lamps", "home decor"]),
    ("MUSTIKA INDAH CERAMIK", "none", None, "pottery (pots and vases)", ["pottery", "pots", "vases"]),
    ("PT ANEKA GALERI NATURAL INDONESIA", "PT", "Yogyakarta", "home-interior sourcing", ["interior sourcing"]),
    ("PT MEZZANI MAHKOTA MATARAM", "PT", None, "handcrafted furniture in wood / terracotta / bamboo / fibre", ["handcrafted furniture", "terracotta", "bamboo", "fibre products"]),
    ("PT PIETRA BIANCA INTERNATIONAL", "PT", None, "premium composite-stone bathware", ["composite stone bathtubs", "basins", "bathware"]),
    ("PT Plank Living Indonesia", "PT", None, "furniture production and export", ["furniture"]),
    ("PT. EXOTICA CREATIVE WORLD", "PT", "Yogyakarta", "fine-arts-inspired creative products", ["fine art products", "creative works"]),
    ("Siji Lifestyle", "none", "Yogyakarta", "character-driven lifestyle products", ["lifestyle products"]),
]


def diy_record(idx: int, row: tuple) -> dict:
    name, prefix, city, sub_industry, products = row
    rec: dict = {
        "id": f"cand_02_{idx:04d}",
        "name": name,
        "classification": "unknown",
        "classification_evidence": (
            "Appears on HIMKI DIY (Yogyakarta) chapter member directory page "
            "(companylists). Directory entry includes a short product/sector "
            "description used to populate products[] and sub_industry; "
            "association listing is INDICATION of furniture/craft sector "
            "presence but does not state each member's role (manufacturer "
            "vs trader vs service)."
        ),
        "industry": "furniture" if "furniture" in sub_industry.lower() or "wood" in sub_industry.lower() else "crafts_decor",
        "sub_industry": sub_industry,
        "products": products,
        "province": "DI Yogyakarta",
        "association_membership": [
            {
                "association": "HIMKI (DI Yogyakarta chapter)",
                "membership_url": HIMKI_DIY_URL,
            }
        ],
        "sources": [
            {
                "url": HIMKI_DIY_URL,
                "source_type": "trade_association",
                "date_accessed": DATE,
                "claim_supported": (
                    "name appears on HIMKI DIY chapter member list with "
                    f"product/sector description: {sub_industry}"
                ),
            }
        ],
        "website_status": "unknown",
        "evidence_tier": "INDICATION",
        "duplicate_of": None,
        "notes": (
            "Richer sub_industry / products than Semarang/Jepara chapters "
            "because DIY directory lists a short description per member. "
            "Classification still 'unknown' pending own-site or registry "
            "evidence."
        ),
        "research_date": DATE,
        "last_checked_date": DATE,
    }
    if city:
        rec["city"] = city
    if prefix and prefix != "none":
        rec["notes"] += f" Legal prefix: {prefix}."
    return rec


new_records = [diy_record(i + 1, row) for i, row in enumerate(DIY_ROWS)]


with REGISTER.open("a", encoding="utf-8") as f:
    for rec in new_records:
        f.write(json.dumps(rec, ensure_ascii=False, separators=(",", ":")) + "\n")


# --- Evidence updates (append-only amendments) ------------------------------

amendments = [
    # Primary-source upgrade: PT. Gabe International
    {
        "id": "upd_02_0001",
        "target_id": "cand_01_0115",
        "amendment_date": DATE,
        "action": "promote_evidence_tier_and_classification",
        "from": {
            "evidence_tier": "INDICATION",
            "classification": "unknown",
        },
        "to": {
            "evidence_tier": "VERIFIED",
            "classification": "manufacturer",
        },
        "new_attributes": {
            "name_alternates": ["Gabe", "Gabe International", "Gabe International Jepara"],
            "website": "https://www.gabe.co.id/",
            "website_status": "live",
            "sub_industry": "handcrafted teak and mahogany indoor/outdoor furniture",
            "products": [
                "coffee tables",
                "consoles",
                "seating",
                "beds",
                "nightstands",
                "wardrobes",
                "dining tables",
                "chairs",
                "loungers",
            ],
            "materials_used": ["teak", "mahogany", "mindi", "suar", "acacia", "reclaimed teak"],
            "address": "Jl. Raya Lebak Bulungan No. 148, Wonorejo, Jepara, Central Java, 59431, Indonesia",
            "certifications_self_stated": ["SVLK (registered number TRIC-IDN.TL.O43)"],
            "export_markets": "50+ countries including Europe, the Americas, Asia and the Pacific",
        },
        "new_sources": [
            {
                "url": "https://www.gabe.co.id/",
                "source_type": "own_website",
                "date_accessed": DATE,
                "claim_supported": (
                    "legal entity PT. Gabe International; year established "
                    "1991; address Jl. Raya Lebak Bulungan No. 148, Wonorejo, "
                    "Jepara, Central Java, 59431; products teak/mahogany "
                    "indoor+outdoor furniture; materials teak, mahogany, "
                    "mindi, suar, acacia, reclaimed teak; SVLK registration "
                    "number TRIC-IDN.TL.O43; export to 50+ countries"
                ),
            }
        ],
        "basis": (
            "Own-website About/Home content states PT. Gabe International is "
            "a manufacturer in Jepara since 1991 with SVLK legal-wood "
            "certification. SVLK (Sistem Verifikasi Legalitas Kayu) is an "
            "Indonesian government-mandated certification applied only to "
            "licensed wood-processing operators; its presence is strong "
            "independent corroboration of manufacturer classification. The "
            "cited SVLK number has NOT been looked up against the Indonesian "
            "SILK registry in this batch; registry cross-check remains "
            "outstanding."
        ),
        "preserved_history": (
            "Original record cand_01_0115 at evidence_tier INDICATION with "
            "classification 'unknown' remains unchanged in register.jsonl. "
            "This amendment supersedes those fields for downstream reporting "
            "but does not rewrite the original row."
        ),
    },
    # Evidence-strengthening only (no tier change): PT Wirasindo Santakarya
    {
        "id": "upd_02_0002",
        "target_id": "cand_01_0002",
        "amendment_date": DATE,
        "action": "add_independent_corroboration",
        "from": {
            "evidence_tier": "VERIFIED",
            "classification": "manufacturer",
        },
        "to": {
            "evidence_tier": "VERIFIED",
            "classification": "manufacturer",
        },
        "new_sources": [
            {
                "url": "https://asmindo.or.id/member-directory/",
                "source_type": "trade_association",
                "date_accessed": DATE,
                "claim_supported": (
                    "PT WIRASINDO SANTAKARYA listed as a member on the "
                    "ASMINDO (Asosiasi Industri Permebelan dan Kerajinan "
                    "Indonesia) national member directory — second "
                    "independent source beyond own-website evidence"
                ),
            }
        ],
        "basis": (
            "Cross-confirmation of existing VERIFIED record with a second, "
            "independent source. Does not change tier or classification; "
            "strengthens the evidence package."
        ),
    },
]


with AMEND.open("a", encoding="utf-8") as f:
    for a in amendments:
        f.write(json.dumps(a, ensure_ascii=False, separators=(",", ":")) + "\n")


# --- Recompute coverage.json with amendments applied ------------------------

records: list[dict] = []
for line in REGISTER.open(encoding="utf-8"):
    line = line.strip()
    if not line:
        continue
    records.append(json.loads(line))

# Apply latest-wins amendments per target_id
latest_amend: dict[str, dict] = {}
for line in AMEND.open(encoding="utf-8"):
    line = line.strip()
    if not line:
        continue
    a = json.loads(line)
    latest_amend[a["target_id"]] = a  # last write wins

for r in records:
    if r["id"] in latest_amend:
        a = latest_amend[r["id"]]
        r["evidence_tier"] = a["to"]["evidence_tier"]
        r["classification"] = a["to"]["classification"]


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
    "amendments_applied": len(latest_amend),
}

city_counter: dict[str, int] = {}
for r in records:
    coverage["by_evidence_tier"][r.get("evidence_tier", "UNKNOWN")] += 1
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

print(f"Appended {len(new_records)} new records to register.jsonl (new total: {len(records)})")
print(f"Appended {len(amendments)} amendments to evidence-updates.jsonl")
print(json.dumps(coverage, ensure_ascii=False, indent=2))
