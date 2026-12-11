# _build_batch03.py
# Batch 03 scaffolding - 2026-12-11
# Appends:
#   - 4 classification-upgrade amendments to evidence-updates.jsonl
#   - 29 new candidate records to register.jsonl (27 GAPMMI INDICATION + 2 new VERIFIED)
#   - Creates queue.json (persistent research queue)
#   - Creates directory-drafts.jsonl (9 VERIFIED-record drafts)
#   - Recomputes coverage.json with latest-wins amendment application
# Append-only discipline: register.jsonl is never rewritten.

from __future__ import annotations
import json
import os
from datetime import date
from collections import Counter

ROOT = os.path.dirname(os.path.abspath(__file__))
REGISTER = os.path.join(ROOT, "register.jsonl")
AMENDMENTS = os.path.join(ROOT, "evidence-updates.jsonl")
COVERAGE = os.path.join(ROOT, "coverage.json")
QUEUE = os.path.join(ROOT, "queue.json")
DRAFTS = os.path.join(ROOT, "directory-drafts.jsonl")

TODAY = "2026-12-11"

# ---------------------------------------------------------------------------
# 4 classification-upgrade amendments (own-site primary-source evidence)
# ---------------------------------------------------------------------------
AMENDMENTS_BATCH03 = [
    {
        "id": "upd_03_0001",
        "target_id": "cand_01_0193",
        "amendment_date": TODAY,
        "action": "promote_evidence_tier_and_classification",
        "from": {"evidence_tier": "INDICATION", "classification": "unknown"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "website": "https://www.indoexim.com/",
            "website_status": "live",
            "sub_industry": "teak indoor and outdoor furniture",
            "products": [
                "sofas", "chairs", "tables", "divans", "headboards",
                "TV cabinets", "shelves", "storage", "bathroom fixtures"
            ],
            "materials_used": ["Indonesian teak"],
            "factory_address": "Jl. Raya Jepara Bangsri KM. 6, Jepara, Jawa Tengah 59452",
            "factory_size_sqm": 39000,
            "head_office_address": "Kompleks Golden Plaza Blok B-25, Jl. RS Fatmawati No. 15, Jakarta Selatan 12420",
            "certifications_self_stated": ["ISO 9001-2008", "INDO TLAS-SVLK", "FSC"],
            "export_markets": "100+ countries (MURI record 2014)"
        },
        "new_sources": [
            {
                "url": "https://www.indoexim.com/pages/about-us",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "legal entity PT. Indoexim International; 25+ years operating; factory 39,000 sqm at Jl. Raya Jepara Bangsri KM. 6 Jepara 59452; head office Jakarta Selatan 12420; teak indoor/outdoor furniture; ISO 9001-2008, INDO TLAS-SVLK, FSC certifications self-stated; export 100+ countries"
            }
        ],
        "basis": "Own-website About page states PT. Indoexim International manufactures teak furniture at a 39,000 sqm Jepara factory with ISO 9001-2008 + INDO TLAS-SVLK + FSC self-stated certifications. INDO TLAS-SVLK is the export variant of SVLK (Indonesian government-mandated legal-wood certification). Combined evidence package: own-site + certification + factory address + export-market disclosure is sufficient for manufacturer classification. Registry cross-check of SVLK number and FSC chain-of-custody code remains outstanding.",
        "preserved_history": "Original record cand_01_0193 at evidence_tier INDICATION with classification 'unknown' remains unchanged in register.jsonl."
    },
    {
        "id": "upd_03_0002",
        "target_id": "cand_01_0119",
        "amendment_date": TODAY,
        "action": "promote_evidence_tier_and_classification",
        "from": {"evidence_tier": "INDICATION", "classification": "unknown"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "website": "https://www.kotajati.co.id/",
            "website_status": "live",
            "sub_industry": "indoor, outdoor and patio furniture",
            "year_established": 1988,
            "address": "Jl. Jepara-Bangsri KM 6.5, Ds. Suwawal Mlonggo, Jepara, Jawa Tengah",
            "materials_used": ["premium timbers"],
            "certifications_self_stated": ["FSC", "SVLK", "SLF"]
        },
        "new_sources": [
            {
                "url": "https://www.kotajati.co.id/",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "Kota Jati operating since 1988 at Jl. Jepara-Bangsri KM 6.5 Ds. Suwawal Mlonggo Jepara; producer of indoor/outdoor/patio furniture with 'high-volume output' capability; FSC + SVLK + SLF certifications self-stated"
            }
        ],
        "basis": "Own-website evidence describes Kota Jati as a producer of furniture at a specific Jepara address since 1988 with FSC + SVLK + SLF certifications self-stated. Legal entity 'PT. Kota Jati Furindo' is the register name from HIMKI directory; the About page content fetched surfaced 'Kota Jati' brand without the explicit PT legal prefix - caveat that legal-entity confirmation remains outstanding. Classification promoted to manufacturer based on own-site 'producer' self-description + address + certifications; evidence package is weaker than Indoexim/Chakra Naga because workforce, year-on-cert, and registration numbers are not stated.",
        "preserved_history": "Original record cand_01_0119 at evidence_tier INDICATION with classification 'unknown' remains unchanged in register.jsonl."
    },
    {
        "id": "upd_03_0003",
        "target_id": "cand_01_0106",
        "amendment_date": TODAY,
        "action": "promote_evidence_tier_and_classification",
        "from": {"evidence_tier": "INDICATION", "classification": "unknown"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "website": "https://www.chakranaga.com/",
            "website_status": "live",
            "sub_industry": "furniture",
            "year_established": 2001,
            "address": "Dusun 1, Suwawal, Kec. Mlonggo, Kabupaten Jepara, Jawa Tengah 59452",
            "factory_size_sqm": 25000,
            "equipment": "10 large-scale industrial machines, in-house R&D + QC",
            "certifications_self_stated": [
                "TKDN (certified by Ministry of Industry)",
                "SVLK (certified by SCS, KAN-accredited)"
            ]
        },
        "new_sources": [
            {
                "url": "https://www.chakranaga.com/",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "legal entity PT. Chakra Naga Furniture; established 2001; 25,000 sqm manufacturing space at Dusun 1 Suwawal Mlonggo Jepara 59452; 10 large-scale industrial machines; in-house R&D + QC; TKDN (Ministry of Industry) + SVLK (SCS, KAN-accredited) self-stated"
            }
        ],
        "basis": "Own-website evidence states PT. Chakra Naga Furniture legal entity, year established 2001, specific Jepara address, 25,000 sqm manufacturing footprint, 10 industrial machines, and two certifications TKDN + SVLK with named certifying bodies (Ministry of Industry; SCS, KAN-accredited). TKDN (Tingkat Komponen Dalam Negeri) is an Indonesian local-content certification issued by the Ministry of Industry - its presence is strong manufacturer corroboration. Registry cross-check of SCS chain-of-custody code remains outstanding.",
        "preserved_history": "Original record cand_01_0106 at evidence_tier INDICATION with classification 'unknown' remains unchanged in register.jsonl."
    },
    {
        "id": "upd_03_0004",
        "target_id": "cand_01_0117",
        "amendment_date": TODAY,
        "action": "promote_evidence_tier_and_classification",
        "from": {"evidence_tier": "INDICATION", "classification": "unknown"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "website": "https://www.cambiumhome.com/",
            "website_status": "live",
            "sub_industry": "indoor and outdoor furniture, OEM/ODM, hospitality/contract",
            "year_established": 1995,
            "address": "Jl. Raya Ngabul KM 8.3, Ngabul, Tahunan, Jepara, Jawa Tengah 59428",
            "materials_used": ["teak", "mahogany", "mindy", "sungkai", "metal", "aluminium", "rattan", "rope"],
            "container_capacity_per_month": "up to 30 containers",
            "service_types": ["OEM private label", "ODM development", "hospitality and contract"],
            "export_markets": "Europe, North America, South America, Middle East, Asia, Africa, Australia"
        },
        "new_sources": [
            {
                "url": "https://www.cambiumhome.com/",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "Cambium Home operating since 1995 at Jl. Raya Ngabul KM 8.3 Ngabul Tahunan Jepara 59428; solid teak + mahogany + mindy + sungkai with metal + aluminium + rattan + rope accents; up to 30 containers per month; OEM/ODM + hospitality/contract services; exports 7 world regions"
            }
        ],
        "basis": "Own-website evidence describes a Jepara furniture operation since 1995 with specific factory address, 8 named materials, 30-container monthly capacity, and 3 named service modes (OEM, ODM, hospitality/contract). Legal entity name 'PT. Cambium Furni Industry' is the register name from HIMKI directory; the About page surfaced 'Cambium Home' brand without the explicit PT legal prefix - caveat that legal-entity confirmation remains outstanding. No certifications stated on the fetched page. Classification promoted to manufacturer based on specific factory address + material list + container capacity + OEM/ODM service model.",
        "preserved_history": "Original record cand_01_0117 at evidence_tier INDICATION with classification 'unknown' remains unchanged in register.jsonl. Note: CV. CAMBIUM FURNITURE (cand_01_0210) is a separate legal entity and is NOT covered by this amendment."
    }
]

# ---------------------------------------------------------------------------
# 27 GAPMMI members (F&B) - INDICATION, classification unknown
# Extracted from https://gapmmi.id/members (member-logo page)
# ---------------------------------------------------------------------------
GAPMMI_MEMBERS = [
    "Inacofood",
    "Golden Plantation",
    "BT Cocoa (Olam)",
    "Kapala Pig Global Santos",
    "Unilever Indonesia",
    "Glico",
    "Cargill Indonesia",
    "Sinar Mas",
    "AIM Food",
    "Ajinomoto Indonesia",
    "Indomilk",
    "So Good",
    "Mondelez International",
    "Kalbe",
    "Coca-Cola Indonesia",
    "Fiva Food",
    "Kino",
    "Forisa",
    "Danone",
    "Nestle Indonesia",
    "Sinar Sosro",
    "Nutrifood",
    "Indofood",
    "Java Indo",
    "Mayora",
    "Frisian Flag",
    "Garuda Food",
]

def gapmmi_record(idx: int, name: str) -> dict:
    note_parts = [
        "GAPMMI (Gabungan Pengusaha Makanan dan Minuman Indonesia) national member page",
        "exposes company logos/banners without structured metadata (province, city, products, legal prefix)",
        "- fields left blank per schema rule 'omit fields not evidenced'"
    ]
    if name == "Kapala Pig Global Santos":
        note_parts.append(
            "Name 'Kapala Pig Global Santos' recorded as-extracted; "
            "likely corresponds to the Kapal Api / Santos Jaya Abadi group (coffee/food) "
            "- disambiguation not attempted in this batch"
        )
    return {
        "id": f"cand_03_{idx:04d}",
        "name": name,
        "classification": "unknown",
        "classification_evidence": (
            "Appears on GAPMMI (Gabungan Pengusaha Makanan dan Minuman Indonesia) "
            "national members page. GAPMMI is the Indonesian Food and Beverage Producers "
            "Association; association name implies producer orientation but the members page "
            "displays company logos only and does not state each member's role."
        ),
        "industry": "food_beverage",
        "association_membership": [
            {"association": "GAPMMI", "membership_url": "https://gapmmi.id/members"}
        ],
        "sources": [
            {
                "url": "https://gapmmi.id/members",
                "source_type": "trade_association",
                "date_accessed": TODAY,
                "claim_supported": "company appears on GAPMMI national members page as a logo"
            }
        ],
        "website_status": "unknown",
        "evidence_tier": "INDICATION",
        "duplicate_of": None,
        "notes": " ".join(note_parts),
        "research_date": TODAY,
        "last_checked_date": TODAY,
    }

# ---------------------------------------------------------------------------
# 2 new VERIFIED records (new provinces)
# ---------------------------------------------------------------------------
NEW_VERIFIED = [
    {
        "id": "cand_03_0028",
        "name": "PT. Diraja Surya Furniture",
        "classification": "manufacturer",
        "classification_evidence": (
            "Own-website About page states PT. Diraja Surya Furniture is a teak-wood "
            "furniture producer established 1998 at Desa Asem Kandang M 24, Kraton, "
            "Pasuruan 67151, East Java, with 300 staff, 4 containers/month capacity, "
            "annual turnover USD 3,000,000, and named export markets. Primary-source "
            "manufacturer attestation."
        ),
        "industry": "furniture",
        "sub_industry": "teak indoor and outdoor furniture",
        "products": [
            "chairs", "tables", "outdoor furniture", "cupboards", "consoles",
            "sofa", "coffee tables", "side tables", "TV cupboards", "accessories",
            "stools", "working tables", "book cases", "bar stools"
        ],
        "materials_used": ["teak wood"],
        "province": "East Java",
        "city": "Pasuruan",
        "district": "Kraton",
        "address": "Desa Asem Kandang M 24, Kraton, Pasuruan 67151, East Java",
        "year_established": 1998,
        "workforce_self_stated": 300,
        "container_capacity_per_month": 4,
        "production_lead_time_days": 60,
        "annual_turnover_self_stated_usd": 3000000,
        "export_markets_named": ["France", "Belgium", "Germany", "Italy", "Sweden"],
        "seaport_self_stated": "Surabaya, East Java",
        "website": "https://diraja-surya.com/",
        "website_status": "live",
        "sources": [
            {
                "url": "https://diraja-surya.com/",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "legal entity PT. Diraja Surya Furniture; est 1998; Desa Asem Kandang M 24 Kraton Pasuruan 67151 East Java; 300 staff; teak wood; 4 containers/month; 60-day lead time; USD 3,000,000 annual turnover; export France/Belgium/Germany/Italy/Sweden; Surabaya seaport; 10-year guarantee"
            }
        ],
        "evidence_tier": "VERIFIED",
        "duplicate_of": None,
        "notes": "No certifications stated on the fetched page. First East Java record in the register. Discovered via general web search for East Java furniture manufacturers; own-site primary-source verification applied on the same day.",
        "research_date": TODAY,
        "last_checked_date": TODAY,
    },
    {
        "id": "cand_03_0029",
        "name": "PT. Cipta Mebelindo Lestari",
        "classification": "manufacturer",
        "classification_evidence": (
            "Own-website states PT. Cipta Mebelindo Lestari at a Medan factory address "
            "(Pasar 1 No.168 Sintis, Percut Sei Tuah, Medan 20371) offering bedroom "
            "furniture, dining sets, occasional tables, bunk beds, baby cribs, futon/sofa "
            "beds, TV cabinets. Primary-source manufacturer attestation. Year established, "
            "workforce, materials, certifications, and export markets are NOT stated on "
            "the fetched page - weaker evidence package than Jepara/East Java candidates."
        ),
        "industry": "furniture",
        "sub_industry": "bedroom and household furniture",
        "products": [
            "bedroom furniture", "dining sets", "occasional tables",
            "bunk beds", "baby cribs", "futon/sofa beds", "TV cabinets"
        ],
        "province": "North Sumatra",
        "city": "Medan",
        "district": "Percut Sei Tuah",
        "address": "Pasar 1 No.168 Sintis, Percut Sei Tuah, Medan 20371",
        "website": "https://www.ciptamebel.com/",
        "website_status": "live",
        "sources": [
            {
                "url": "https://www.ciptamebel.com/",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "legal entity PT. Cipta Mebelindo Lestari; Medan factory address at Pasar 1 No.168 Sintis Percut Sei Tuah Medan 20371; bedroom/dining/occasional/bunk/baby/futon/TV-cabinet furniture"
            }
        ],
        "evidence_tier": "VERIFIED",
        "duplicate_of": None,
        "notes": "Weaker evidence package - site returned Wix e-commerce configuration content rather than a full About page. Year established, workforce, materials used, certifications, and export markets NOT stated. First North Sumatra record in the register.",
        "research_date": TODAY,
        "last_checked_date": TODAY,
    }
]

# ---------------------------------------------------------------------------
# Append amendments and new records
# ---------------------------------------------------------------------------
def append_jsonl(path: str, rows: list[dict]) -> int:
    added = 0
    with open(path, "a", encoding="utf-8", newline="\n") as fp:
        for row in rows:
            fp.write(json.dumps(row, ensure_ascii=False) + "\n")
            added += 1
    return added

amend_added = append_jsonl(AMENDMENTS, AMENDMENTS_BATCH03)

gapmmi_rows = [gapmmi_record(i + 1, name) for i, name in enumerate(GAPMMI_MEMBERS)]
register_rows = gapmmi_rows + NEW_VERIFIED
register_added = append_jsonl(REGISTER, register_rows)

# ---------------------------------------------------------------------------
# Recompute coverage.json applying latest-wins amendments
# ---------------------------------------------------------------------------
def load_jsonl(path: str) -> list[dict]:
    out = []
    with open(path, encoding="utf-8") as fp:
        for line in fp:
            line = line.strip()
            if line:
                out.append(json.loads(line))
    return out

def apply_amendments(records: list[dict], amends: list[dict]) -> list[dict]:
    by_id = {r["id"]: dict(r) for r in records}
    for a in amends:
        tid = a["target_id"]
        if tid not in by_id:
            continue
        rec = by_id[tid]
        to = a.get("to", {})
        for k, v in to.items():
            rec[k] = v
        for k, v in (a.get("new_attributes") or {}).items():
            rec[k] = v
        existing_src = rec.get("sources", [])
        rec["sources"] = existing_src + (a.get("new_sources") or [])
        by_id[tid] = rec
    # preserve insertion order from register
    return [by_id[r["id"]] for r in records]

register_now = load_jsonl(REGISTER)
amends_now = load_jsonl(AMENDMENTS)
effective = apply_amendments(register_now, amends_now)

by_province = Counter(r.get("province", "unknown") for r in effective)
by_industry = Counter(r.get("industry", "unknown") for r in effective)
by_tier = Counter(r.get("evidence_tier", "UNKNOWN") for r in effective)
by_class = Counter(r.get("classification", "unknown") for r in effective)
by_city = Counter(r.get("city") for r in effective if r.get("city"))
by_pi = Counter(
    f'{r.get("province", "unknown")}|{r.get("industry", "unknown")}' for r in effective
)

coverage = {
    "last_updated": TODAY,
    "total_candidates": len(effective),
    "by_province": dict(by_province),
    "by_industry": dict(by_industry),
    "by_province_industry": dict(by_pi),
    "by_evidence_tier": {
        "VERIFIED": by_tier.get("VERIFIED", 0),
        "INDICATION": by_tier.get("INDICATION", 0),
        "ESTIMATE": by_tier.get("ESTIMATE", 0),
        "UNVERIFIED": by_tier.get("UNVERIFIED", 0),
        "UNKNOWN": by_tier.get("UNKNOWN", 0),
    },
    "by_classification": dict(by_class),
    "by_city_top10": dict(by_city.most_common(10)),
    "amendments_applied": len(amends_now),
}

with open(COVERAGE, "w", encoding="utf-8", newline="\n") as fp:
    json.dump(coverage, fp, ensure_ascii=False, indent=2)

# ---------------------------------------------------------------------------
# Directory drafts (9 current VERIFIED candidates after amendments applied)
# ---------------------------------------------------------------------------
verified_ids = [r["id"] for r in effective if r.get("evidence_tier") == "VERIFIED"]

def make_draft(seq: int, rec: dict) -> dict:
    sources = [s.get("url") for s in rec.get("sources", []) if s.get("url")]
    materials = rec.get("materials_used") or rec.get("materials") or []
    certs = rec.get("certifications_self_stated") or []
    display = {
        "display_name": rec["name"],
        "classification": rec.get("classification"),
        "industry": rec.get("industry"),
        "sub_industry": rec.get("sub_industry"),
        "province": rec.get("province"),
        "city": rec.get("city"),
        "district": rec.get("district"),
        "address": rec.get("address") or rec.get("factory_address"),
        "year_established": rec.get("year_established"),
        "factory_size_sqm": rec.get("factory_size_sqm"),
        "workforce_self_stated": rec.get("workforce_self_stated"),
        "products": rec.get("products"),
        "materials_used": materials,
        "container_capacity_per_month": rec.get("container_capacity_per_month"),
        "export_markets": rec.get("export_markets") or rec.get("export_markets_named"),
        "certifications_self_stated": certs,
        "website": rec.get("website"),
    }
    # drop empty fields so a draft only surfaces fact-backed values
    display = {k: v for k, v in display.items() if v not in (None, "", [], {})}
    return {
        "id": f"draft_{seq:04d}",
        "target_candidate_id": rec["id"],
        "status": "DRAFT_PENDING_REVIEW",
        "display": display,
        "evidence_sources": sources,
        "do_not_publish_until": [
            "legal counsel sign-off on §6.F supplier-contact release consent",
            "legal counsel sign-off on §6.G supplier release consent entity",
            "§44 v1.5 amendment signed per §33",
            "F49-F55 resolved and Fnew56-Fnew63 opened+resolved",
            "image licensing framework signed off",
            "counsel sign-off on display-field defamation / PDP Law risk"
        ],
        "notes": "Local draft only. No customer-facing publication. Not written to any production DB.",
        "built_date": TODAY,
    }

effective_by_id = {r["id"]: r for r in effective}
drafts = [make_draft(i + 1, effective_by_id[vid]) for i, vid in enumerate(verified_ids)]

with open(DRAFTS, "w", encoding="utf-8", newline="\n") as fp:
    for d in drafts:
        fp.write(json.dumps(d, ensure_ascii=False) + "\n")

# ---------------------------------------------------------------------------
# Persistent queue.json (survives session end)
# ---------------------------------------------------------------------------
# All INDICATION records with a legal prefix of PT or CV (prioritise formal
# legal entities over UD/individual prefixes) and no website yet ...
# These are the primary enrichment targets: a PT/CV name + city is a stronger
# search seed than a bare name.

def legal_prefix_score(name: str) -> int:
    u = name.upper()
    if u.startswith("PT."): return 3
    if u.startswith("PT "): return 3
    if u.startswith("CV."): return 2
    if u.startswith("CV "): return 2
    if u.startswith("UD."): return 1
    if u.startswith("UD "): return 1
    return 0

pending = []
for r in effective:
    if r.get("evidence_tier") != "INDICATION":
        continue
    if r.get("website"):
        continue
    score = legal_prefix_score(r.get("name", ""))
    if score == 0 and r.get("industry") != "food_beverage":
        continue
    pending.append({
        "candidate_id": r["id"],
        "name": r["name"],
        "industry": r.get("industry"),
        "province": r.get("province"),
        "city": r.get("city"),
        "priority_score": score,
        "proposed_action": "web-search for own-website; if found, WebFetch; if primary-source evidence sufficient, write classification-upgrade amendment"
    })

pending.sort(key=lambda p: (-p["priority_score"], p.get("city") or "", p["candidate_id"]))

queue = {
    "schema_version": "1.0",
    "purpose": "Persistent research queue. Survives session end. Read before each batch to resume work.",
    "last_updated": TODAY,
    "cursor": {
        "last_completed_batch": "batch-03",
        "next_proposed_batch": "batch-04",
        "next_pending_candidate_id": pending[0]["candidate_id"] if pending else None,
        "next_pending_name": pending[0]["name"] if pending else None,
    },
    "statuses": {
        "pending": len(pending),
        "in_progress": 0,
        "completed_this_session": [
            {"id": "cand_01_0001", "name": "CV. Mekar Asih Rotan", "outcome": "VERIFIED batch 01"},
            {"id": "cand_01_0002", "name": "PT Wirasindo Santakarya", "outcome": "VERIFIED batch 01 + cross-corroborated batch 02"},
            {"id": "cand_01_0115", "name": "PT. Gabe International", "outcome": "VERIFIED via amendment upd_02_0001 batch 02"},
            {"id": "cand_01_0193", "name": "PT. INDOEXIM INTERNATIONAL", "outcome": "VERIFIED via amendment upd_03_0001 batch 03"},
            {"id": "cand_01_0119", "name": "PT. Kota Jati Furindo", "outcome": "VERIFIED via amendment upd_03_0002 batch 03"},
            {"id": "cand_01_0106", "name": "PT. Chakra Naga Furniture", "outcome": "VERIFIED via amendment upd_03_0003 batch 03"},
            {"id": "cand_01_0117", "name": "PT. Cambium Furni Industry", "outcome": "VERIFIED via amendment upd_03_0004 batch 03"},
            {"id": "cand_03_0028", "name": "PT. Diraja Surya Furniture", "outcome": "VERIFIED on first fetch batch 03"},
            {"id": "cand_03_0029", "name": "PT. Cipta Mebelindo Lestari", "outcome": "VERIFIED on first fetch batch 03"}
        ],
        "blocked": [
            {"source_or_id": "https://www.posteakfurniture.com/", "reason": "403 Forbidden on first fetch; no retry per sealed fetcher doctrine"},
            {"source_or_id": "http://ebakofurniture.com/about", "reason": "ERR_TLS_CERT_ALTNAME_INVALID; no TLS-bypass per sealed fetcher doctrine"},
            {"source_or_id": "https://indonesiantextile.org/en/directory", "reason": "Per-company detail-page hrefs not surfaced by extractor; 800+ names-only entries not promotable in bulk"},
            {"source_or_id": "https://asmindo.or.id/member-directory/", "reason": "Public directory exposes only 5 members despite claimed 2000+"},
            {"source_or_id": "https://asmindo.or.id/komisariat-daerah/", "reason": "25 chapter names shown without individual chapter URLs"},
            {"source_or_id": "https://www.mamagreen.com/about-us/", "reason": "About page did not surface Indonesia address or workforce - no primary-source promotion"},
            {"source_or_id": "https://www.ptpacificfurniture.id/about-us", "reason": "Extractor returned CSS/Astra-theme content only - no primary-source attestation surfaced"}
        ],
        "last_successful_checkpoint": {
            "batch": "batch-03",
            "timestamp": TODAY,
            "register_record_count": len(effective),
            "verified_count": by_tier.get("VERIFIED", 0),
            "amendments_count": len(amends_now)
        }
    },
    "pending_count": len(pending),
    "pending_top_30": pending[:30],
    "honest_caveats": [
        "Queue is file-based and survives session end.",
        "Queue does NOT execute itself. It is a work list to be processed by a Claude session or a human researcher.",
        "No scheduler, cron, service, or background process is installed on this machine by this script.",
        "Processing resumes only when a session is started and this file is consulted."
    ]
}

with open(QUEUE, "w", encoding="utf-8", newline="\n") as fp:
    json.dump(queue, fp, ensure_ascii=False, indent=2)

# ---------------------------------------------------------------------------
# Report to stdout
# ---------------------------------------------------------------------------
print(f"Amendments appended: {amend_added}")
print(f"Register records appended: {register_added}")
print(f"Register total records: {len(register_now)}")
print(f"Effective VERIFIED (post-amendment): {by_tier.get('VERIFIED', 0)}")
print(f"Effective INDICATION (post-amendment): {by_tier.get('INDICATION', 0)}")
print(f"By province: {dict(by_province)}")
print(f"By industry: {dict(by_industry)}")
print(f"Directory drafts written: {len(drafts)} -> {DRAFTS}")
print(f"Queue written: {QUEUE}")
print(f"Coverage written: {COVERAGE}")
print(f"Pending queue size: {len(pending)}")
if pending:
    print(f"Next pending: {pending[0]['candidate_id']} {pending[0]['name']}")
