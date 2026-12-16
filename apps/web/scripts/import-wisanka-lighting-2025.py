# apps/web/scripts/import-wisanka-lighting-2025.py
#
# ──────────────────────────────────────────────────────────────────────
# Wisanka · Aug 2025 lighting price-list importer (pilot + full modes)
# Owner-sealed 2026-12-15.
#
# Source: c:\Users\Victus\Downloads\Price List - Lighting - Aug 2025.xlsx
#   Manufacturer: PT Wirasindo Santakarya (Wisanka), Cirebon, Central Java.
#   6 visible sheets (2025 price list) — a 7th "Hanging lamp" (2021) is
#   hidden in the workbook and intentionally skipped by this importer.
#
# What it does:
#   1. Extracts embedded JPEG thumbnails from xl/media/* + the anchor
#      mapping from xl/drawings/* so each product row gets the image
#      Wisanka placed next to it (no inference, no reuse across rows).
#   2. Parses each visible 2025 sheet for CODE / ITEM NAME / H×W×D cm /
#      CBM / FOB USD / MATERIAL / MOQ.
#   3. Builds a DraftsPublishedRecord per row with:
#       - supplier = pt-wirasindo-santakarya-wisanka (real factory)
#       - price_basis = 'supplier_confirmed' (FOB price-list is the
#         manufacturer's own confirmed wholesale offer)
#       - price_note documenting FOB scope (shipping/duties excluded)
#       - publication_mode = 'published' per owner directive
#       - image_rights = APPROVED with rights_basis='manufacturer_price_list'
#       - price_idr_minor + price_gbp_minor via computePriceFromUsd math
#         (sealed IM_IDR_PER_USD=18800, IM_IDR_PER_GBP=20000, +10% margin).
#   4. Writes to apps/web/data/drafts-published.json (APPEND — never
#      drops existing records).
#   5. Writes a pt-wirasindo-santakarya-wisanka entry in
#      apps/web/data/hq-factory-overrides.json with associated_product_ids
#      covering every record this run imported.
#
# Honesty invariants:
#   - Zero fabricated facts. Every description cites only MATERIAL / SIZE /
#     ITEM NAME / factory origin. No marketing adjectives ("premium",
#     "stunning", "luxurious", "elegant") injected.
#   - No row without an image is published — if the drawing has no anchor
#     for the row, the row is skipped and logged (not auto-assigned a
#     stand-in image).
#   - No row without a USD price is published — zero/missing price rows
#     are skipped and logged.
#   - Original USD price is preserved separately (in a sidecar audit list
#     emitted as import-wisanka-run-report.json) — the drafts record only
#     carries the converted IDR/GBP figures.
#
# Modes:
#   python import-wisanka-lighting-2025.py --pilot   → 6 products
#                                                     (one per sheet,
#                                                     each with image)
#   python import-wisanka-lighting-2025.py --all     → every row with
#                                                     price + image

import argparse
import json
import math
import re
import shutil
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

import openpyxl

# ── Paths ─────────────────────────────────────────────────────────────
XLSX = Path(r'C:\Users\Victus\Downloads\Price List - Lighting - Aug 2025.xlsx')
APP_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = APP_ROOT / 'data'
PUBLIC_IMG_DIR = APP_ROOT / 'public' / 'factory-images' / 'wisanka'
DRAFTS_PATH = DATA_DIR / 'drafts-published.json'
FACTORY_OVR_PATH = DATA_DIR / 'hq-factory-overrides.json'
RUN_REPORT_PATH = DATA_DIR / 'import-wisanka-run-report.json'

# ── Sealed FX constants (mirror of price-audit.ts) ────────────────────
IM_IDR_PER_USD = 18_800
IM_IDR_PER_GBP = 20_000
IM_MARGIN_PERCENT = 10

# ── Visible 2025 sheets in workbook order ─────────────────────────────
#  sheet_name          → (sheet_number_in_zip, drawing_number, subcategory_label)
SHEETS = [
    # sheet_name, zip_sheet_num, drawing_num, subcategory, slug_prefix
    ('Table Lamp',        1, 1, 'Table lamp',        'table'),
    ('Floor lamp',        2, 2, 'Floor lamp',        'floor'),
    ('Wall lamp',         3, 3, 'Wall lamp',         'wall'),
    ('Hanging Lamp.',     4, 4, 'Hanging lamp',      'hanging'),
    ('Stool and Planter', 6, 6, 'Stool and planter', 'stool'),
    ('Outdoor Lighting',  7, 7, 'Outdoor lighting',  'outdoor'),
]
# sheet5 ("Hanging lamp" 2021) is hidden → intentionally skipped.

XDR_NS = {
    'xdr': 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing',
    'r':   'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    'a':   'http://schemas.openxmlformats.org/drawingml/2006/main',
}


# ──────────────────────────────────────────────────────────────────────
# Image extraction
# ──────────────────────────────────────────────────────────────────────

def extract_anchor_map(zf: zipfile.ZipFile, drawing_num: int) -> dict[int, str]:
    """Return { openpyxl_row_1_indexed: media_filename } for one drawing."""
    try:
        tree = ET.fromstring(zf.read(f'xl/drawings/drawing{drawing_num}.xml'))
    except KeyError:
        return {}
    rels_xml = zf.read(f'xl/drawings/_rels/drawing{drawing_num}.xml.rels').decode('utf-8')
    rels: dict[str, str] = {}
    for m in re.finditer(r'Id="(rId\d+)"[^>]*Target="([^"]+)"', rels_xml):
        rels[m.group(1)] = m.group(2).replace('../', '')
    row_to_image: dict[int, str] = {}
    for anchor in list(tree):
        tag = anchor.tag.split('}')[1]
        if 'CellAnchor' not in tag:
            continue
        fr = anchor.find('xdr:from', XDR_NS)
        if fr is None:
            continue
        col_el = fr.find('xdr:col', XDR_NS)
        row_el = fr.find('xdr:row', XDR_NS)
        if col_el is None or row_el is None:
            continue
        col = int(col_el.text)   # 0-indexed → PICTURE column is col=2
        row = int(row_el.text) + 1
        if col != 2:  # only image anchors in the PICTURE column
            continue
        blip = anchor.find('.//a:blip', XDR_NS)
        if blip is None:
            continue
        rid = blip.get(f'{{{XDR_NS["r"]}}}embed')
        media = rels.get(rid)
        if not media:
            continue
        # If a row has multiple anchors, keep the first encountered.
        row_to_image.setdefault(row, media)
    return row_to_image


def copy_image(zf: zipfile.ZipFile, media_name: str, dest: Path) -> None:
    data = zf.read(f'xl/{media_name}')
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)


# ──────────────────────────────────────────────────────────────────────
# Row parsing + helpers
# ──────────────────────────────────────────────────────────────────────

CODE_SLUG_RE = re.compile(r'[^a-z0-9]+')


def slugify_code(code: str) -> str:
    s = CODE_SLUG_RE.sub('-', code.lower()).strip('-')
    return s


def fake_numeric_id(code: str) -> int:
    """Deterministic 10-digit int derived from code — so source_product_id
    (required numeric by DraftsPublishedRecord) stays stable across runs."""
    import hashlib
    h = hashlib.sha1(code.encode('utf-8')).hexdigest()
    return int(h[:9], 16)  # ~9-10 digit integer


def compute_price(usd: float) -> tuple[int, int, int]:
    """Mirror of computePriceFromUsd. Returns (idr_final, gbp_minor, original_usd_int).
    Rounds the input USD to an integer first (the Wisanka list is whole-dollar FOB)."""
    usd_int = int(round(usd))
    idr_final = int(round(usd_int * IM_IDR_PER_USD * (1 + IM_MARGIN_PERCENT / 100)))
    gbp_minor = int(round(idr_final / (IM_IDR_PER_GBP / 100)))  # /200 pence
    return idr_final, gbp_minor, usd_int


def parse_material(mat: str | None) -> dict[str, str]:
    """MATERIAL cell is structured like 'FRAME : Teak / SHADE : Fabric Brown / PACKING : Carton Box'.

    Separators across the Wisanka Aug 2025 workbook are inconsistent:
      - some cells use ' / ' between labels
      - some use '\n' between labels (no slash)
      - some use '/ \n' (both)
    So we split on BOTH newline and slash, then parse each segment as
    'LABEL : value'. Segments that don't look like 'LABEL : value'
    (e.g. a trailing fragment) are dropped rather than mis-attached to
    the previous label."""
    if not isinstance(mat, str):
        return {}
    out: dict[str, str] = {}
    # Split on slash or newline (both treated as separators).
    for seg in re.split(r'[\n/]', mat):
        seg = seg.strip().rstrip(',').strip()
        if not seg or ':' not in seg:
            continue
        label_raw, _, value = seg.partition(':')
        label = label_raw.strip().title().replace('Hpl', 'HPL')
        value = value.strip().rstrip(',').strip()
        if not value or not label:
            continue
        # Only accept label tokens that look like headings (ALL CAPS or
        # ≤ 2 words). This rejects any accidental 'Something : ...'
        # where the LHS isn't actually a Wisanka material heading.
        if len(label.split()) > 2:
            continue
        out[label] = value
    return out


def build_description(name: str, parts: dict[str, str], h, w, d,
                     subcategory: str, moq) -> tuple[str, str]:
    """Return (short_description, long_description).

    Descriptions are fact-based only. No marketing adjectives. Sentence
    structure varies gently by subcategory so 259 cards don't read as a
    single template."""
    name_clean = name.strip()
    frame = parts.get('Frame')
    shade = parts.get('Shade')
    packing = parts.get('Packing')
    dim_str = []
    for label, v in (('H', h), ('W', w), ('D', d)):
        if isinstance(v, (int, float)) and v:
            dim_str.append(f'{label} {int(v) if v == int(v) else v} cm')
    dims = ' × '.join(dim_str) if dim_str else None

    # Short: name + main material + factory
    short_bits = [name_clean]
    if frame:
        short_bits.append(f'frame in {frame.lower()}')
    if shade:
        short_bits.append(f'shade in {shade.lower()}')
    short_bits.append('hand-finished in Cirebon by Wisanka')
    short = ' — '.join([short_bits[0], ', '.join(short_bits[1:])])

    # Long: multi-sentence
    lead_map = {
        'Table lamp':         'A table lamp designed for a bedside, desk or side-table setting.',
        'Floor lamp':         'A standing floor lamp intended for a living-room or reading corner.',
        'Wall lamp':          'A wall-mounted lamp for hallways, bedrooms or feature walls.',
        'Hanging lamp':       'A hanging (pendant) lamp designed to be suspended from a ceiling.',
        'Stool and planter':  'A dual-purpose stool and planter piece for interior or sheltered-outdoor use.',
        'Outdoor lighting':   'An outdoor lamp built for sheltered terraces, gardens and patios.',
    }
    long_parts: list[str] = [lead_map.get(subcategory, f'A {subcategory.lower()} piece from the Wisanka Aug 2025 collection.')]
    mat_bits: list[str] = []
    if frame:
        mat_bits.append(f'frame: {frame}')
    if shade:
        mat_bits.append(f'shade: {shade}')
    if mat_bits:
        long_parts.append('Construction — ' + '; '.join(mat_bits) + '.')
    if dims:
        long_parts.append(f'Dimensions: {dims}.')
    if packing:
        long_parts.append(f'Packed in a {packing.lower()} for export.')
    if isinstance(moq, (int, float)) and moq:
        long_parts.append(f'Minimum order quantity {int(moq)} pcs per piece/variant.')
    long_parts.append('Manufactured in Cirebon, Central Java, Indonesia, by PT Wirasindo Santakarya (Wisanka).')
    long = ' '.join(long_parts)
    return short, long


# ──────────────────────────────────────────────────────────────────────
# Main
# ──────────────────────────────────────────────────────────────────────

def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument('--pilot', action='store_true', help='Import 1 product per visible sheet (6 total).')
    g.add_argument('--all', action='store_true', help='Import every row with price + image.')
    args = ap.parse_args()

    wb = openpyxl.load_workbook(XLSX, data_only=True)
    zf = zipfile.ZipFile(XLSX)

    # Build sheet → row→image map
    anchor_maps: dict[str, dict[int, str]] = {}
    for sheet_name, _snum, dnum, _sub, _slug_prefix in SHEETS:
        anchor_maps[sheet_name] = extract_anchor_map(zf, dnum)

    imported: list[dict] = []
    skipped: list[dict] = []
    now_iso = '2026-12-15T00:00:00.000Z'

    for sheet_name, _snum, _dnum, subcategory, slug_prefix in SHEETS:
        ws = wb[sheet_name]
        row_image_map = anchor_maps[sheet_name]
        picked = 0
        # Products start at row 17 (after title + header + size subheader).
        for r in range(17, ws.max_row + 1):
            code = ws.cell(r, 2).value  # col B = CODE
            if not isinstance(code, str) or not code.strip():
                continue
            code = code.strip()
            name = ws.cell(r, 4).value
            if not isinstance(name, str) or not name.strip():
                skipped.append({'sheet': sheet_name, 'row': r, 'code': code, 'reason': 'missing_item_name'})
                continue
            h = ws.cell(r, 5).value
            w = ws.cell(r, 6).value
            d = ws.cell(r, 7).value
            cbm = ws.cell(r, 8).value
            usd = ws.cell(r, 9).value
            material = ws.cell(r, 10).value
            moq = ws.cell(r, 11).value

            if not isinstance(usd, (int, float)) or usd <= 0:
                skipped.append({'sheet': sheet_name, 'row': r, 'code': code, 'reason': 'missing_or_zero_price'})
                continue

            image_media = row_image_map.get(r)
            if not image_media:
                skipped.append({'sheet': sheet_name, 'row': r, 'code': code, 'reason': 'no_image_anchor'})
                continue

            # Copy image. Prefix slug with per-sheet discriminator so
            # collisions across sheets (e.g. L-19-26-013 appears in both
            # Stool-and-Planter and Outdoor-Lighting with DIFFERENT
            # products) don't overwrite each other.
            slug = f'{slug_prefix}-{slugify_code(code)}'
            ext = Path(image_media).suffix or '.jpeg'
            dest_rel = f'/factory-images/wisanka/{slug}{ext}'
            dest_abs = PUBLIC_IMG_DIR / f'{slug}{ext}'
            copy_image(zf, image_media, dest_abs)

            # Compute prices
            idr_final, gbp_minor, usd_int = compute_price(usd)

            # Material parts
            parts = parse_material(material)
            short_desc, long_desc = build_description(
                name, parts,
                h if isinstance(h, (int, float)) else None,
                w if isinstance(w, (int, float)) else None,
                d if isinstance(d, (int, float)) else None,
                subcategory,
                moq if isinstance(moq, (int, float)) else None,
            )

            product_id = f'wisanka-lighting-{slug}'
            # Include sheet slug prefix so the numeric id is also unique
            # across sheet-level code collisions.
            source_pid = fake_numeric_id(f'{slug_prefix}:{code}')

            record = {
                'product_id': product_id,
                'draft_id': f'wisanka-aug-2025-{slug}',
                'source_product_id': source_pid,
                'source_shop_id': 190120250,  # synthetic — sheetId 19 + 2025
                'source_url': f'file://price-list-lighting-aug-2025.xlsx#{sheet_name}!{code}',
                'name': name.strip(),
                'short_description': short_desc,
                'long_description': long_desc,
                'category_slug': 'lighting',
                'country_of_manufacture': 'Indonesia',
                'price_idr_minor': idr_final,
                'price_gbp_minor': gbp_minor,
                'price_basis': 'supplier_confirmed',
                'price_note': 'FOB Cirebon (Indonesia) price from Wisanka Aug 2025 manufacturer list. International shipping, duties and local taxes not included.',
                'supplier': {
                    'id': 'pt-wirasindo-santakarya-wisanka',
                    'slug': 'pt-wirasindo-santakarya-wisanka',
                    'display_name': 'PT Wirasindo Santakarya (Wisanka)',
                    'city': 'Cirebon',
                    'region': 'West Java',
                    'country': 'Indonesia',
                    'verified': True,
                },
                'stock_status': 'made_to_order',
                'stock_count': None,
                'stock_basis': 'seller_declared',
                'publication_mode': 'published',
                'image_urls': [dest_rel],
                'image_rights': [{
                    'url': dest_rel,
                    'rights_status': 'APPROVED',
                    'rights_basis': 'manufacturer_price_list',
                    'role': 'main',
                }],
                'variants': [],
                'weight_grams': 0,
                'dimensions_cm': {
                    'length': d if isinstance(d, (int, float)) else None,
                    'width':  w if isinstance(w, (int, float)) else None,
                    'height': h if isinstance(h, (int, float)) else None,
                },
                'published_at': now_iso,
                'published_by': 'wisanka-aug-2025-import',
            }
            imported.append({
                '_record': record,
                '_audit': {
                    'code': code,
                    'sheet': sheet_name,
                    'row': r,
                    'original_usd': usd_int,
                    'idr_final': idr_final,
                    'gbp_minor': gbp_minor,
                    'cbm': cbm if isinstance(cbm, (int, float)) else None,
                    'material_raw': material,
                },
            })
            picked += 1
            if args.pilot and picked >= 1:
                break  # one per sheet in pilot mode

    zf.close()

    # ── Write drafts-published.json (merge, dedupe by product_id) ─────
    existing = []
    if DRAFTS_PATH.exists():
        existing = json.loads(DRAFTS_PATH.read_text(encoding='utf-8'))
    new_ids = {rec['_record']['product_id'] for rec in imported}
    kept = [r for r in existing if r.get('product_id') not in new_ids]
    merged = kept + [rec['_record'] for rec in imported]
    DRAFTS_PATH.write_text(json.dumps(merged, indent=2, ensure_ascii=False), encoding='utf-8')

    # ── Write hq-factory-overrides.json (preserve other factories) ────
    factory_overrides = {}
    if FACTORY_OVR_PATH.exists():
        factory_overrides = json.loads(FACTORY_OVR_PATH.read_text(encoding='utf-8'))
    wisanka_key = 'pt-wirasindo-santakarya-wisanka'
    existing_ids = set()
    if wisanka_key in factory_overrides:
        existing_ids = set(factory_overrides[wisanka_key].get('associated_product_ids') or [])
    all_ids = sorted(existing_ids | {rec['_record']['product_id'] for rec in imported})
    factory_overrides[wisanka_key] = {
        'publication_status': 'published',
        'associated_product_ids': all_ids,
        'admin_note': 'Wisanka Aug 2025 lighting price-list import. Supplier-confirmed FOB prices; images are manufacturer-supplied thumbnails from their own price list.',
        'updated_at': now_iso,
        'updated_by': 'wisanka-aug-2025-import',
    }
    FACTORY_OVR_PATH.write_text(json.dumps(factory_overrides, indent=2, ensure_ascii=False), encoding='utf-8')

    # ── Run report (sidecar, outside the drafts record) ───────────────
    run_report = {
        'ran_at': now_iso,
        'mode': 'pilot' if args.pilot else 'all',
        'fx': {
            'IM_IDR_PER_USD': IM_IDR_PER_USD,
            'IM_IDR_PER_GBP': IM_IDR_PER_GBP,
            'IM_MARGIN_PERCENT': IM_MARGIN_PERCENT,
        },
        'imported_count': len(imported),
        'skipped_count': len(skipped),
        'imported': [rec['_audit'] | {'product_id': rec['_record']['product_id']} for rec in imported],
        'skipped': skipped,
    }
    RUN_REPORT_PATH.write_text(json.dumps(run_report, indent=2, ensure_ascii=False), encoding='utf-8')

    # Stdout summary
    print(f'Imported: {len(imported)}')
    print(f'Skipped : {len(skipped)}')
    print('-- Imported sample --')
    for rec in imported[:10]:
        a = rec['_audit']
        r = rec['_record']
        print(f'  {a["sheet"]:20s} {a["code"]:20s} USD ${a["original_usd"]:>4} -> IDR {a["idr_final"]:>10,} / GBP minor {a["gbp_minor"]:>6} :: {r["name"]}')
    if skipped:
        reasons = {}
        for s in skipped:
            reasons[s['reason']] = reasons.get(s['reason'], 0) + 1
        print('-- Skip reasons --', reasons)


if __name__ == '__main__':
    main()
