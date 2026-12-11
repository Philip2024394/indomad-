# _build_batch04.py
# Batch 04 scaffolding - 2026-12-11
# Introduces the Founder-requested `corroboration_level` field:
#   - "claims_only"              : only the company's own website makes the claim
#   - "independently_corroborated": another credible non-company source supports the claim
#   - "registry_checked"         : a specific certification number or legal identity has been
#                                  verified against an authoritative registry
# Appends:
#   - 2 new VERIFIED candidate records (own-site primary source): Romi Violeta, Tjakrindo Mas
#   - 2 new INDICATION records (search-sourced, no own-site fetched): Nitori, Tunas
#   - 4 new INDICATION Bali IKM records (new province Bali) classified as home_industry
#   - 9 amendments:
#       * 2 add_corroboration (Kota Jati, Cambium) resolving legal-entity caveats
#       * 7 annotate_corroboration_level for the 7 other VERIFIED records
# Recomputes queue.json and coverage.json. Writes directory-drafts.jsonl refreshed.

from __future__ import annotations
import json
import os
from collections import Counter

ROOT = os.path.dirname(os.path.abspath(__file__))
REGISTER = os.path.join(ROOT, "register.jsonl")
AMENDMENTS = os.path.join(ROOT, "evidence-updates.jsonl")
COVERAGE = os.path.join(ROOT, "coverage.json")
QUEUE = os.path.join(ROOT, "queue.json")
DRAFTS = os.path.join(ROOT, "directory-drafts.jsonl")

TODAY = "2026-12-11"

# ---------------------------------------------------------------------------
# New VERIFIED records (East Java)
# ---------------------------------------------------------------------------
NEW_VERIFIED = [
    {
        "id": "cand_04_0001",
        "name": "PT Romi Violeta",
        "classification": "manufacturer",
        "classification_evidence": (
            "Own-website Company page states PT Romi Violeta established 1982 in Buduran, "
            "Sidoarjo, East Java with a 38,000 sqm facility (26,000 sqm production area), "
            "ISO certification from TUV CERT (certificate 01 100 008973, Nov 2000), "
            "and export profile USA 60%% / Europe 20%% / Asia 20%%. Primary-source "
            "manufacturer attestation. Workforce not stated."
        ),
        "industry": "furniture",
        "sub_industry": "indoor furniture, mirrors and decor",
        "products": [
            "bedroom furniture", "dining room furniture", "living room furniture",
            "mirrors and mirrored furniture", "solid rattan", "wrought iron-metal furniture",
            "decor accessories"
        ],
        "materials_used": ["wood", "wicker", "solid rattan", "wrought iron-metal", "mirrors", "glass"],
        "province": "East Java",
        "city": "Sidoarjo",
        "district": "Buduran",
        "year_established": 1982,
        "facility_total_sqm": 38000,
        "production_area_sqm": 26000,
        "production_capacity_self_stated": "over 50 x 40 FCL per shift",
        "export_markets_named": ["USA (60%)", "Europe (20%)", "Asia (20%)"],
        "certifications_self_stated": ["ISO (TUV CERT, cert no. 01 100 008973, Nov 2000)"],
        "website": "http://www.romivioleta.biz/",
        "website_status": "live",
        "sources": [
            {
                "url": "http://www.romivioleta.biz/company",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "PT Romi Violeta est 1982 Buduran Sidoarjo East Java; 38,000 sqm total / 26,000 sqm production; wood/wicker/rattan/metal/mirrors; ISO TUV CERT 01 100 008973 Nov 2000; USA 60% EU 20% Asia 20% export; capacity over 50 x 40 FCL per shift"
            }
        ],
        "evidence_tier": "VERIFIED",
        "corroboration_level": "claims_only",
        "corroboration_notes": "Primary-source own-site only. ISO certificate number 01 100 008973 has NOT been cross-checked against the TUV registry. Independent trade-association corroboration also not yet sourced.",
        "duplicate_of": None,
        "notes": "Second East Java VERIFIED record. Facility size + ISO certificate with named cert number + specific export percentages are strong self-stated evidence; independent/registry corroboration is the outstanding step.",
        "research_date": TODAY,
        "last_checked_date": TODAY,
    },
    {
        "id": "cand_04_0002",
        "name": "PT. Tjakrindo Mas",
        "classification": "manufacturer",
        "classification_evidence": (
            "Own-website wood-furniture division page states PT. Tjakrindo Mas operates a "
            "wood furniture division since 1996 at Jl. Raya Kepatihan 168-A, Menganti, "
            "Gresik, East Java, producing bedroom and dining sets using plywood/MDF/leather/"
            "rattan/iron/marble with BACCI CNC woodworking machinery. Primary-source "
            "manufacturer attestation. Workforce, certifications not stated."
        ),
        "industry": "furniture",
        "sub_industry": "bedroom and dining sets, multi-division group",
        "products": ["bedroom sets", "dining table sets", "custom furniture for US/EU markets"],
        "materials_used": ["plywood", "MDF", "leather", "rattan", "iron", "marble", "raisin", "fabric"],
        "province": "East Java",
        "city": "Gresik",
        "district": "Menganti",
        "address": "Jl. Raya Kepatihan 168-A, Menganti, Gresik, East Java",
        "wood_furniture_division_since": 1996,
        "equipment": "BACCI CNC woodworking machinery",
        "export_markets_named": ["United States", "Europe"],
        "website": "https://tjakrindomas.com/",
        "website_status": "live",
        "sources": [
            {
                "url": "https://tjakrindomas.com/division-wood-furniture/",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "PT. Tjakrindo Mas wood furniture division since 1996; Jl. Raya Kepatihan 168-A Menganti Gresik East Java; bedroom + dining sets; plywood/MDF/leather/rattan/iron/marble; BACCI CNC machinery; export US + EU"
            }
        ],
        "evidence_tier": "VERIFIED",
        "corroboration_level": "claims_only",
        "corroboration_notes": "Primary-source own-site only. Parent group founding year not stated on wood-furniture division page. Certifications not stated. Independent corroboration outstanding.",
        "duplicate_of": None,
        "notes": "Multi-division group (office equipment, pipe, wood furniture, concrete). Record scopes only the wood-furniture division. Third East Java VERIFIED record.",
        "research_date": TODAY,
        "last_checked_date": TODAY,
    }
]

# ---------------------------------------------------------------------------
# New INDICATION records (search-sourced, no own-site fetched this cycle)
# ---------------------------------------------------------------------------
NEW_INDICATION_EAST = [
    {
        "id": "cand_04_0003",
        "name": "PT. Nitori Furniture Indonesia",
        "classification": "unknown",
        "classification_evidence": (
            "Search snippets (zoominfo, foursquare, LinkedIn, jobstreet) describe PT. Nitori "
            "Furniture Indonesia as a Japanese-foreign-investment furniture manufacturer at "
            "Jl Pulau Kangean No 9, Komplek KIM 1 Kav 38, Mabar, Medan, North Sumatra 20244. "
            "Own-website www.ptmi.co.id noted but NOT fetched this cycle. "
            "Classification not promoted beyond 'unknown' pending own-site primary source."
        ),
        "industry": "furniture",
        "province": "North Sumatra",
        "city": "Medan",
        "district": "Mabar (KIM 1 industrial estate)",
        "address_self_stated": "Jl Pulau Kangean No 9 Komplek KIM 1 Kav 38 Mabar Medan 20244",
        "website_candidate": "https://www.ptmi.co.id/",
        "website_status": "unknown",
        "foreign_investment_claim": "Japanese (Nitori group)",
        "sources": [
            {
                "url": "https://id.foursquare.com/v/pt-nitori-furniture-indonesia/4e72e907ae6050af79a7daa3",
                "source_type": "search_engine",
                "date_accessed": TODAY,
                "claim_supported": "address Jl Pulau Kangean No 9 Komplek KIM 1 Kav 38 Mabar Medan 20244"
            },
            {
                "url": "https://www.zoominfo.com/c/nitori-furniture-indonesia-pt/548702941",
                "source_type": "search_engine",
                "date_accessed": TODAY,
                "claim_supported": "company profile reference"
            }
        ],
        "evidence_tier": "INDICATION",
        "duplicate_of": None,
        "notes": "Second North Sumatra record. Own-site own-fetch deferred to batch 05 queue. Foreign-investment claim (Japanese Nitori group parent) surfaced in search but not confirmed from own-site.",
        "research_date": TODAY,
        "last_checked_date": TODAY,
    },
    {
        "id": "cand_04_0004",
        "name": "PT Tunas Furniture Indonesia",
        "classification": "unknown",
        "classification_evidence": (
            "Search snippets (panjiva, daftarperusahaan, bizearch) describe PT Tunas Furniture "
            "Indonesia as a wooden furniture manufacturer at Jl Bintoro Desa Wonokoyo, Beji, "
            "Pasuruan, East Java 67154, producing knocked-down furniture, veneer, sawn timbers "
            "and logs. No own-site surfaced. Classification 'unknown' pending primary source."
        ),
        "industry": "furniture",
        "sub_industry": "knocked-down furniture, veneer, sawn timbers, logs",
        "province": "East Java",
        "city": "Pasuruan",
        "district": "Beji",
        "address_self_stated": "Jl Bintoro Desa Wonokoyo, Beji, Pasuruan, East Java 67154",
        "website_status": "unknown",
        "sources": [
            {
                "url": "https://panjiva.com/PT-Tunas-Furniture-Indonesia/1226078",
                "source_type": "search_engine",
                "date_accessed": TODAY,
                "claim_supported": "address Jl Bintoro Desa Wonokoyo Beji Pasuruan 67154"
            }
        ],
        "evidence_tier": "INDICATION",
        "duplicate_of": None,
        "notes": "No own-site surfaced in search. Secondary-source address only. Not promoted beyond INDICATION.",
        "research_date": TODAY,
        "last_checked_date": TODAY,
    }
]

# ---------------------------------------------------------------------------
# Bali IKM INDICATION records (new province Bali, classification home_industry)
# Sourced from Dekranasda Bali news items referencing field visits to specific IKM
# ---------------------------------------------------------------------------
BALI_IKM = [
    {
        "name": "IKM Rocke Handycraft",
        "district": "Desa Medewi",
        "regency": "Jembrana",
        "sub_industry_hint": "handicraft",
    },
    {
        "name": "IKM Bali Rajut",
        "district": "Kelurahan Sangkaragung",
        "regency": "Jembrana",
        "sub_industry_hint": "rajut (knitting/crochet)",
    },
    {
        "name": "IKM Looka Swarna",
        "district": "Desa Batuagung",
        "regency": "Jembrana",
        "sub_industry_hint": "handicraft",
    },
    {
        "name": "IKM Tunjung Mas",
        "district": "Desa Tukadaya",
        "regency": "Jembrana",
        "sub_industry_hint": "handicraft",
    }
]

def bali_record(idx: int, row: dict) -> dict:
    return {
        "id": f"cand_04_{(idx + 4):04d}",
        "name": row["name"],
        "classification": "home_industry",
        "classification_evidence": (
            "IKM = Industri Kecil dan Menengah (Small and Medium Industry). Named in "
            "Dekranasda Bali (regional government handicraft council) field-visit news items "
            "- Dekranasda is a government-adjacent body advising SMEs on craft production. "
            "Classification 'home_industry' reflects the IKM category; promotion to a more "
            "specific classification (artisan, workshop, manufacturer) requires own-site or "
            "regency-level IKM registry primary source."
        ),
        "industry": "crafts_decor",
        "sub_industry": row["sub_industry_hint"],
        "province": "Bali",
        "regency": row["regency"],
        "district": row["district"],
        "association_membership": [
            {"association": "Dekranasda Bali", "membership_url": "https://dekranasda.baliprov.go.id/"}
        ],
        "sources": [
            {
                "url": "https://bmc.baliprov.go.id/news/title/tinjau-ikm-di-buleleng-pj-ketua-dekranasda-bali-dorong-kreativitas-dan-inovasi-perajin",
                "source_type": "industry_publication",
                "date_accessed": TODAY,
                "claim_supported": "IKM names referenced in Dekranasda Bali / Bali provincial government news coverage of field visits to Jembrana regency IKM producers"
            }
        ],
        "website_status": "unknown",
        "evidence_tier": "INDICATION",
        "duplicate_of": None,
        "notes": "Bali first province entries. Dekranasda Bali launched a website (dekranasda.baliprov.go.id) but the central IKM directory URL was not surfaced in this search; per-regency IKM listings via Dinas Perindustrian may exist but are not yet located.",
        "research_date": TODAY,
        "last_checked_date": TODAY,
    }

BALI_RECORDS = [bali_record(i, row) for i, row in enumerate(BALI_IKM)]

# ---------------------------------------------------------------------------
# 9 Amendments
# ---------------------------------------------------------------------------
AMENDMENTS_BATCH04 = [
    {
        "id": "upd_04_0001",
        "target_id": "cand_01_0119",
        "amendment_date": TODAY,
        "action": "add_corroboration_and_resolve_legal_entity",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "legal_entity_confirmed": "PT. Kota Jati Furindo",
            "legal_entity_resolution_basis": "D&B business directory + Companies House ID + loker.id + panjiva + emis independently reference 'PT Kota Jati Furindo' at the same Jl. Raya Bangsri KM 6.5 Ds. Suwawal Mlonggo Jepara 59452 address with incorporation date 2002-01-31 and business registration number 47894",
            "incorporation_date_self_stated": "2002-01-31",
            "business_registration_number_self_stated": "47894",
            "workforce_range_self_stated": "1,001 - 5,000 (per D&B 2024 data)",
            "corroboration_level": "independently_corroborated"
        },
        "new_sources": [
            {
                "url": "https://www.dnb.com/business-directory/company-profiles/pt-kota-jati-furindo.0803a4b1e652a9cfaa8f230fe9928c1c",
                "source_type": "search_engine",
                "date_accessed": TODAY,
                "claim_supported": "PT KOTA JATI FURINDO incorporated 2002-01-31; business registration 47894; address Jalan Raya Bangsri KM. 6,5 Suwawal Jepara; furniture-wood industry"
            },
            {
                "url": "https://companieshouse.id/kota-jati-furindo",
                "source_type": "search_engine",
                "date_accessed": TODAY,
                "claim_supported": "Companies-House-ID entry for PT. KOTA JATI FURINDO"
            },
            {
                "url": "https://panjiva.com/PT-Kota-Jati-Furindo/1224965",
                "source_type": "search_engine",
                "date_accessed": TODAY,
                "claim_supported": "Trade data reference confirms address Jl. Raya Jepara - Bangsri KM. 6.5 Ds. Suwawal Mlonggo Jepara 59452"
            }
        ],
        "basis": "Resolves the legal-entity caveat recorded on upd_03_0002. Three independent non-company sources (D&B, Companies House ID, Panjiva) reference the exact legal entity 'PT. Kota Jati Furindo' at the own-website address with a specific incorporation date (2002-01-31) and registration number (47894). This is the first record in the register to reach corroboration_level=independently_corroborated through non-company sources. NIB (modern OSS identifier) remains outstanding; only legacy business-registration number has surfaced.",
        "preserved_history": "Original record cand_01_0119 (INDICATION/unknown) and the earlier upd_03_0002 (VERIFIED/manufacturer with legal-entity caveat) both remain unchanged on file."
    },
    {
        "id": "upd_04_0002",
        "target_id": "cand_01_0117",
        "amendment_date": TODAY,
        "action": "add_corroboration_and_resolve_legal_entity",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "legal_entity_confirmed": "PT. Cambium Furni Industri",
            "legal_entity_spelling_note": "Legal entity is 'Industri' (Indonesian spelling), not 'Industry' - HIMKI directory used the Anglicised 'Industry' spelling; the second company domain cambium.co.id and three independent sources all use 'Industri'",
            "second_own_domain": "https://www.cambium.co.id/",
            "founding_year_cambium_co_id": 2000,
            "founders_self_stated": ["Timotius Budiawan", "Paul Soegiarto"],
            "factories_list": [
                {"name": "Wonorejo Factory", "address": "Jl. Jepara-Lebak KM. 6, Wonorejo, Jepara 59415", "sqm": 9466},
                {"name": "Kedungcino Factory", "address": "Jl. Kedungcino-Lebak KM. 1, Kedungcino, Jepara 59432", "sqm": 1656.4},
                {"name": "Sekembu Factory", "address": "Bandengan Village, Jepara 59432", "sqm": 2802.5}
            ],
            "total_facility_sqm": 23000,
            "workforce_self_stated": 350,
            "machines_total": 99,
            "cnc_machines": 9,
            "annual_container_capacity": 250,
            "corroboration_level": "independently_corroborated",
            "year_discrepancy_note": "cambiumhome.com retail brand page states 'since 1995'; cambium.co.id industrial site states 'Estd since 2000'. Both self-statements recorded; discrepancy not resolved. Possible reading: brand lineage 1995, legal entity PT. Cambium Furni Industri registered 2000."
        },
        "new_sources": [
            {
                "url": "https://www.cambium.co.id/factory/",
                "source_type": "own_website",
                "date_accessed": TODAY,
                "claim_supported": "legal entity PT. Cambium Furni Industri; est 2000; 3 factories (Wonorejo 9466 m², Kedungcino 1656 m², Sekembu 2802 m², total 23,000 m²); 350 employees; 99 machines (9 CNC); 250 containers/year"
            },
            {
                "url": "https://en.indotrading.com/cambiumfurniindustry",
                "source_type": "industry_publication",
                "date_accessed": TODAY,
                "claim_supported": "PT Cambium Furni Industry (as Anglicised) listed as Indonesia/Jepara furniture supplier of 'perabot komersial'"
            },
            {
                "url": "https://ifexindonesia.com/index.php/visitors/exhibitor/1677/cambium-furni-industri",
                "source_type": "industry_publication",
                "date_accessed": TODAY,
                "claim_supported": "IFEX 2021 exhibitor listing confirms 'Cambium Furni Industri' entity"
            },
            {
                "url": "https://sgpgrid.com/company/pt-cambium-furni-industri-ID0000",
                "source_type": "search_engine",
                "date_accessed": TODAY,
                "claim_supported": "third-party company-profile reference to PT CAMBIUM FURNI INDUSTRI"
            }
        ],
        "basis": "Resolves the legal-entity caveat recorded on upd_03_0004. Four independent sources (one second own-domain + IFEX exhibitor listing + indotrading + sgpgrid) reference the legal entity under the Indonesian spelling 'Industri'. The cambium.co.id/factory page is primary-source for the three-factory inventory (23,000 m² total), 350-employee headcount, 99-machine inventory, and 250-container annual capacity. Corroboration_level raised to independently_corroborated. CV. CAMBIUM FURNITURE (cand_01_0210) remains a separate, distinct entity and is NOT covered by this amendment.",
        "preserved_history": "Original record cand_01_0117 (INDICATION/unknown) and the earlier upd_03_0004 (VERIFIED/manufacturer with legal-entity caveat) both remain unchanged on file."
    },
    {
        "id": "upd_04_0003",
        "target_id": "cand_01_0001",
        "amendment_date": TODAY,
        "action": "annotate_corroboration_level",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "corroboration_level": "claims_only",
            "corroboration_notes": "VERIFIED tier is based on CV. Mekar Asih Rotan own-website only. No second independent source has been sourced for the 1988 founding year, the 165-worker count, or the 30-40-container/month export capacity."
        },
        "basis": "Retroactive annotation per Founder instruction distinguishing company-website claims from independently corroborated facts.",
        "preserved_history": "Original record cand_01_0001 unchanged."
    },
    {
        "id": "upd_04_0004",
        "target_id": "cand_01_0002",
        "amendment_date": TODAY,
        "action": "annotate_corroboration_level",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "corroboration_level": "independently_corroborated",
            "corroboration_notes": "PT Wirasindo Santakarya was independently corroborated in upd_02_0002 via the ASMINDO national member-directory page. ASMINDO is the Indonesian Furniture Industry Association, non-company source. Self-stated FSC+BSCI+SVLK certifications have NOT been cross-checked against the certifier registries - certification-level independent check is still outstanding."
        },
        "basis": "Retroactive annotation confirming existing ASMINDO corroboration raises this record to independently_corroborated at the legal-entity + address level. Certification-level corroboration remains outstanding.",
        "preserved_history": "Original record cand_01_0002 unchanged. Earlier upd_02_0002 unchanged."
    },
    {
        "id": "upd_04_0005",
        "target_id": "cand_01_0115",
        "amendment_date": TODAY,
        "action": "annotate_corroboration_level",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "corroboration_level": "claims_only",
            "sister_own_domain": "http://www.gabeart.com/",
            "corroboration_notes": "Both gabe.co.id and gabeart.com are Gabe-owned domains surfacing the same PT. Gabe International entity with SVLK code TRIC-IDN.TL.O43 and Jepara base. Second own-domain is NOT independent corroboration - it is the same legal entity's second marketing surface. SVLK code TRIC-IDN.TL.O43 is referenced on multiple Gabe product pages but has NOT been queried against the official SILK portal silk.menlhk.go.id in this batch. An earlier memory note speculating that gabeart.com might be a distinct North Sumatra entity is CORRECTED here - both domains serve the Jepara PT. Gabe International."
        },
        "basis": "Retroactive annotation; also corrects an earlier working assumption that gabeart.com might be a different legal entity. The North-Sumatra 'PT Gabe International' surfaced in an earlier search appears to have been a mis-attribution by the search engine.",
        "preserved_history": "Original record cand_01_0115 (INDICATION/unknown) and upd_02_0001 (VERIFIED/manufacturer) unchanged."
    },
    {
        "id": "upd_04_0006",
        "target_id": "cand_01_0193",
        "amendment_date": TODAY,
        "action": "annotate_corroboration_level",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "corroboration_level": "claims_only",
            "corroboration_notes": "PT. Indoexim International VERIFIED tier rests on indoexim.com own-website only. ISO 9001-2008, INDO TLAS-SVLK, and FSC certification claims have NOT been cross-checked against the respective certifier registries. The 100+ export countries claim is tied to a MURI-Record attestation (MURI = Indonesian record archive) which could be an independent corroboration source but has not been queried in this batch."
        },
        "basis": "Retroactive annotation.",
        "preserved_history": "Original record cand_01_0193 (INDICATION/unknown) and upd_03_0001 (VERIFIED/manufacturer) unchanged."
    },
    {
        "id": "upd_04_0007",
        "target_id": "cand_01_0106",
        "amendment_date": TODAY,
        "action": "annotate_corroboration_level",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "corroboration_level": "claims_only",
            "corroboration_notes": "PT. Chakra Naga Furniture VERIFIED tier rests on chakranaga.com own-website only. TKDN certification (Ministry of Industry) and SVLK (SCS, KAN-accredited) are named with certifying bodies but the specific registration numbers are NOT stated on the fetched page and have NOT been looked up in the TKDN registry (tkdn.kemenperin.go.id) or SILK registry (silk.menlhk.go.id) in this batch."
        },
        "basis": "Retroactive annotation.",
        "preserved_history": "Original record cand_01_0106 (INDICATION/unknown) and upd_03_0003 (VERIFIED/manufacturer) unchanged."
    },
    {
        "id": "upd_04_0008",
        "target_id": "cand_03_0028",
        "amendment_date": TODAY,
        "action": "annotate_corroboration_level",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "corroboration_level": "claims_only",
            "corroboration_notes": "PT. Diraja Surya Furniture VERIFIED tier rests on diraja-surya.com own-website only. 300-staff workforce claim, USD 3,000,000 annual turnover claim, 4-containers/month capacity claim, and 10-year guarantee claim have NOT been independently corroborated. No certifications stated on the page to cross-check."
        },
        "basis": "Retroactive annotation.",
        "preserved_history": "Original record cand_03_0028 unchanged."
    },
    {
        "id": "upd_04_0009",
        "target_id": "cand_03_0029",
        "amendment_date": TODAY,
        "action": "annotate_corroboration_level",
        "from": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "to": {"evidence_tier": "VERIFIED", "classification": "manufacturer"},
        "new_attributes": {
            "corroboration_level": "claims_only",
            "corroboration_notes": "PT. Cipta Mebelindo Lestari VERIFIED tier rests on ciptamebel.com own-website only (weaker evidence package - year, workforce, materials, certifications, export markets all unstated on the fetched page). No independent corroboration sourced in this batch. The Founder-noted concern 'less evidence of manufacturing scale' is reflected directly in corroboration_notes."
        },
        "basis": "Retroactive annotation per Founder instruction, explicitly recording the thin evidence package for this record.",
        "preserved_history": "Original record cand_03_0029 unchanged."
    }
]

# ---------------------------------------------------------------------------
# Apply writes
# ---------------------------------------------------------------------------
def append_jsonl(path: str, rows: list[dict]) -> int:
    added = 0
    with open(path, "a", encoding="utf-8", newline="\n") as fp:
        for row in rows:
            fp.write(json.dumps(row, ensure_ascii=False) + "\n")
            added += 1
    return added

amend_added = append_jsonl(AMENDMENTS, AMENDMENTS_BATCH04)

register_rows = NEW_VERIFIED + NEW_INDICATION_EAST + BALI_RECORDS
register_added = append_jsonl(REGISTER, register_rows)

# ---------------------------------------------------------------------------
# Recompute coverage.json with latest-wins amendment application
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
        for k, v in (a.get("to") or {}).items():
            rec[k] = v
        for k, v in (a.get("new_attributes") or {}).items():
            rec[k] = v
        existing_src = rec.get("sources", [])
        rec["sources"] = existing_src + (a.get("new_sources") or [])
        by_id[tid] = rec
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
by_corrob = Counter(
    r.get("corroboration_level", "not_annotated")
    for r in effective if r.get("evidence_tier") == "VERIFIED"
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
    "by_corroboration_level_within_VERIFIED": dict(by_corrob),
    "amendments_applied": len(amends_now),
}

with open(COVERAGE, "w", encoding="utf-8", newline="\n") as fp:
    json.dump(coverage, fp, ensure_ascii=False, indent=2)

# ---------------------------------------------------------------------------
# Refresh directory-drafts.jsonl
# ---------------------------------------------------------------------------
verified = [r for r in effective if r.get("evidence_tier") == "VERIFIED"]
def make_draft(seq: int, rec: dict) -> dict:
    sources = [s.get("url") for s in rec.get("sources", []) if s.get("url")]
    materials = rec.get("materials_used") or rec.get("materials") or []
    certs = rec.get("certifications_self_stated") or []
    display = {
        "display_name": rec["name"],
        "legal_entity_confirmed": rec.get("legal_entity_confirmed"),
        "classification": rec.get("classification"),
        "industry": rec.get("industry"),
        "sub_industry": rec.get("sub_industry"),
        "province": rec.get("province"),
        "city": rec.get("city"),
        "district": rec.get("district"),
        "address": rec.get("address") or rec.get("factory_address"),
        "factories_list": rec.get("factories_list"),
        "year_established": rec.get("year_established") or rec.get("founding_year_cambium_co_id"),
        "incorporation_date": rec.get("incorporation_date_self_stated"),
        "factory_size_sqm": rec.get("factory_size_sqm") or rec.get("facility_total_sqm") or rec.get("total_facility_sqm"),
        "production_area_sqm": rec.get("production_area_sqm"),
        "workforce": rec.get("workforce_self_stated") or rec.get("workforce_range_self_stated"),
        "products": rec.get("products"),
        "materials_used": materials,
        "container_capacity_per_month": rec.get("container_capacity_per_month"),
        "annual_container_capacity": rec.get("annual_container_capacity"),
        "export_markets": rec.get("export_markets") or rec.get("export_markets_named"),
        "certifications_self_stated": certs,
        "website": rec.get("website"),
        "corroboration_level": rec.get("corroboration_level", "not_annotated"),
    }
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

drafts = [make_draft(i + 1, r) for i, r in enumerate(verified)]
with open(DRAFTS, "w", encoding="utf-8", newline="\n") as fp:
    for d in drafts:
        fp.write(json.dumps(d, ensure_ascii=False) + "\n")

# ---------------------------------------------------------------------------
# Refresh queue.json (regenerate from current effective state)
# ---------------------------------------------------------------------------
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
    if score == 0 and r.get("industry") not in ("food_beverage", "crafts_decor"):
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
    "schema_version": "1.1",
    "purpose": "Persistent research queue. Survives session end. Read before each batch to resume work.",
    "last_updated": TODAY,
    "cursor": {
        "last_completed_batch": "batch-04",
        "next_proposed_batch": "batch-05",
        "next_pending_candidate_id": pending[0]["candidate_id"] if pending else None,
        "next_pending_name": pending[0]["name"] if pending else None,
    },
    "statuses": {
        "pending": len(pending),
        "in_progress": 0,
        "completed_this_session_batches_01_04": [
            {"id": "cand_01_0001", "name": "CV. Mekar Asih Rotan", "outcome": "VERIFIED batch 01", "corroboration_level": "claims_only"},
            {"id": "cand_01_0002", "name": "PT Wirasindo Santakarya", "outcome": "VERIFIED batch 01 + ASMINDO corroboration batch 02", "corroboration_level": "independently_corroborated"},
            {"id": "cand_01_0115", "name": "PT. Gabe International", "outcome": "VERIFIED via amendment upd_02_0001 batch 02", "corroboration_level": "claims_only"},
            {"id": "cand_01_0193", "name": "PT. INDOEXIM INTERNATIONAL", "outcome": "VERIFIED via amendment upd_03_0001 batch 03", "corroboration_level": "claims_only"},
            {"id": "cand_01_0119", "name": "PT. Kota Jati Furindo", "outcome": "VERIFIED via amendment upd_03_0002 batch 03 + legal-entity resolved batch 04", "corroboration_level": "independently_corroborated"},
            {"id": "cand_01_0106", "name": "PT. Chakra Naga Furniture", "outcome": "VERIFIED via amendment upd_03_0003 batch 03", "corroboration_level": "claims_only"},
            {"id": "cand_01_0117", "name": "PT. Cambium Furni Industri", "outcome": "VERIFIED via amendment upd_03_0004 batch 03 + legal-entity resolved batch 04", "corroboration_level": "independently_corroborated"},
            {"id": "cand_03_0028", "name": "PT. Diraja Surya Furniture", "outcome": "VERIFIED on first fetch batch 03", "corroboration_level": "claims_only"},
            {"id": "cand_03_0029", "name": "PT. Cipta Mebelindo Lestari", "outcome": "VERIFIED on first fetch batch 03", "corroboration_level": "claims_only"},
            {"id": "cand_04_0001", "name": "PT Romi Violeta", "outcome": "VERIFIED on first fetch batch 04", "corroboration_level": "claims_only"},
            {"id": "cand_04_0002", "name": "PT. Tjakrindo Mas", "outcome": "VERIFIED on first fetch batch 04", "corroboration_level": "claims_only"}
        ],
        "blocked": [
            {"source_or_id": "https://www.posteakfurniture.com/", "reason": "403 Forbidden; sealed fetcher doctrine"},
            {"source_or_id": "http://ebakofurniture.com/about", "reason": "ERR_TLS_CERT_ALTNAME_INVALID; sealed fetcher doctrine"},
            {"source_or_id": "https://indonesiantextile.org/en/directory", "reason": "Per-company detail-page hrefs not surfaced"},
            {"source_or_id": "https://asmindo.or.id/member-directory/", "reason": "Public directory exposes only 5 members"},
            {"source_or_id": "https://asmindo.or.id/komisariat-daerah/", "reason": "25 chapter names shown without URLs"},
            {"source_or_id": "https://www.mamagreen.com/about-us/", "reason": "No Indonesia address on fetched page"},
            {"source_or_id": "https://www.ptpacificfurniture.id/about-us", "reason": "Extractor returned CSS/Astra content only"},
            {"source_or_id": "https://silk.menlhk.go.id/", "reason": "SILK official portal not directly queried in batch 04; search-engine references only"},
            {"source_or_id": "https://tkdn.kemenperin.go.id/", "reason": "TKDN registry not directly queried"},
            {"source_or_id": "https://dekranasda.baliprov.go.id/", "reason": "Central IKM directory URL not surfaced; only field-visit news items"}
        ],
        "last_successful_checkpoint": {
            "batch": "batch-04",
            "timestamp": TODAY,
            "register_record_count": len(effective),
            "verified_count": by_tier.get("VERIFIED", 0),
            "amendments_count": len(amends_now),
            "corroboration_within_verified": dict(by_corrob)
        }
    },
    "pending_count": len(pending),
    "pending_top_30": pending[:30],
    "honest_caveats": [
        "Queue is file-based and survives session end.",
        "Queue does NOT execute itself. It is a work list to be processed by a Claude session or a human researcher.",
        "No scheduler, cron, service, or background process is installed on this machine by this batch.",
        "Processing resumes only when a session is started and this file is consulted.",
        "Corroboration_level=claims_only means the record's VERIFIED status is still based on a single own-site source and should be read with that caveat."
    ]
}

with open(QUEUE, "w", encoding="utf-8", newline="\n") as fp:
    json.dump(queue, fp, ensure_ascii=False, indent=2)

print(f"Amendments appended: {amend_added}")
print(f"Register records appended: {register_added}")
print(f"Register total records: {len(register_now)}")
print(f"Effective VERIFIED (post-amendment): {by_tier.get('VERIFIED', 0)}")
print(f"  claims_only: {by_corrob.get('claims_only', 0)}")
print(f"  independently_corroborated: {by_corrob.get('independently_corroborated', 0)}")
print(f"  registry_checked: {by_corrob.get('registry_checked', 0)}")
print(f"Effective INDICATION (post-amendment): {by_tier.get('INDICATION', 0)}")
print(f"By province: {dict(by_province)}")
print(f"By industry: {dict(by_industry)}")
print(f"By classification: {dict(by_class)}")
print(f"Directory drafts refreshed: {len(drafts)} -> {DRAFTS}")
print(f"Queue refreshed: {QUEUE}")
print(f"Coverage refreshed: {COVERAGE}")
print(f"Pending queue size: {len(pending)}")
if pending:
    print(f"Next pending: {pending[0]['candidate_id']} {pending[0]['name']}")
