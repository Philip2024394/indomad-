# scripts/run-argos.py
#
# Stage 2 — argos-translate ID->EN benchmark
# Reads results/tesseract-raw.json, translates each ocr_text block,
# writes results/argos-translations.json + results/argos-summary.md
#
# Honesty invariants:
#   - Input images are NOT touched.
#   - Translation is machine-only — marked as such in the output. Any
#     final "approved translation" must be human-authored in the HQ
#     editor. This script never produces a publishable string.
#   - Brand-badge tokens are FLAGGED (not removed) per owner directive
#     2026-12-14: "Don't automatically remove brand badges or packaging
#     wording. Flag questionable content for human review."
#   - No internet calls after the one-time model download below.

import json
import os
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
RESULTS = HERE.parent / 'results'
RAW_IN = RESULTS / 'tesseract-raw.json'
RAW_OUT = RESULTS / 'argos-translations.json'
MD_OUT = RESULTS / 'argos-summary.md'

# Known marketplace/seller tokens that may appear burnt into round-2
# images. Presence is a FLAG, not a cue to redact.
BRAND_FLAG_TOKENS = [
    'ISKU', 'SHOPEE', 'TOKOPEDIA', 'LAZADA', 'BLIBLI', 'BUKALAPAK',
    'MALL', 'OFFICIAL STORE', 'FLASH SALE', 'BRAND CHOICE',
]


def ensure_model():
    """Download id->en package once; skip if already installed."""
    import argostranslate.package as pkg
    import argostranslate.translate as tr
    installed = tr.get_installed_languages()
    have_id = any(l.code == 'id' for l in installed)
    have_en = any(l.code == 'en' for l in installed)
    if have_id and have_en:
        print('argos: id+en already installed, skipping download')
        return
    print('argos: updating package index...')
    pkg.update_package_index()
    available = pkg.get_available_packages()
    want = next((p for p in available if p.from_code == 'id' and p.to_code == 'en'), None)
    if not want:
        raise SystemExit('No id->en package available from argos repository.')
    print('argos: installing id-to-en package ...')
    path = want.download()
    pkg.install_from_path(path)
    print('argos: model installed')


def flag_brands(text: str) -> list[str]:
    hits = []
    up = text.upper()
    for t in BRAND_FLAG_TOKENS:
        if t in up:
            hits.append(t)
    return hits


def translate_text(text: str) -> str:
    import argostranslate.translate as tr
    if not text.strip():
        return ''
    return tr.translate(text, 'id', 'en')


def main():
    if not RAW_IN.exists():
        raise SystemExit(f'Missing {RAW_IN} — run Stage 1 first.')
    ensure_model()

    with RAW_IN.open('r', encoding='utf-8') as f:
        src = json.load(f)

    out_records = []
    for r in src['records']:
        rec = dict(r)
        rec['translation_en'] = None
        rec['translation_elapsed_ms'] = None
        rec['translation_error'] = None
        rec['brand_tokens_flagged'] = flag_brands(r.get('ocr_text') or '')
        if r.get('error') is not None:
            # Preserve OCR error; nothing to translate.
            out_records.append(rec)
            continue
        txt = (r.get('ocr_text') or '').strip()
        if not txt:
            out_records.append(rec)
            continue
        t0 = time.perf_counter()
        try:
            en = translate_text(txt)
            rec['translation_en'] = en
            rec['translation_elapsed_ms'] = int((time.perf_counter() - t0) * 1000)
            print(f"  [{r['index']}/25] {r['slug']}/{r['file']} — {rec['translation_elapsed_ms']} ms, flagged={rec['brand_tokens_flagged']}")
        except Exception as e:  # noqa: BLE001
            rec['translation_error'] = str(e)
            rec['translation_elapsed_ms'] = int((time.perf_counter() - t0) * 1000)
            print(f"  [{r['index']}/25] ERROR: {e}")
        out_records.append(rec)

    out = {
        'ran_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'engine': 'argos-translate 1.11.0 id->en',
        'records': out_records,
    }
    RAW_OUT.write_text(json.dumps(out, indent=2, ensure_ascii=False), encoding='utf-8')
    print(f'Wrote {RAW_OUT}')

    # Markdown summary
    oks = [r for r in out_records if r.get('translation_error') is None and r.get('translation_en') is not None]
    errs = [r for r in out_records if r.get('translation_error')]
    total_ms = sum(r['translation_elapsed_ms'] or 0 for r in out_records)
    avg_ms = int(total_ms / len(oks)) if oks else 0

    md = []
    md.append('# argos-translate ID->EN benchmark — 2026-12-14')
    md.append('')
    md.append(f'- Records: {len(out_records)} ({len(oks)} translated, {len(errs)} errors)')
    md.append(f'- Total translate elapsed: {total_ms/1000:.1f} s')
    md.append(f'- Mean per-image translate latency: {avg_ms} ms')
    md.append(f'- Images with brand tokens flagged: {sum(1 for r in out_records if r["brand_tokens_flagged"])}')
    md.append('')
    md.append('## Per-image results (truncated to 160 chars each)')
    md.append('')
    for r in out_records:
        md.append(f'### {r["index"]}. {r["slug"]}/{r["file"]}')
        md.append('')
        md.append(f'- OCR conf: {r.get("mean_confidence")}, words: {r.get("word_count")}, translate ms: {r.get("translation_elapsed_ms")}')
        if r['brand_tokens_flagged']:
            md.append(f'- **Flagged brand tokens**: {", ".join(r["brand_tokens_flagged"])}  (⚠ human review required — NOT auto-removed)')
        md.append('')
        ocr = (r.get('ocr_text') or '').replace('\n', ' / ')
        en = (r.get('translation_en') or '').replace('\n', ' / ')
        md.append(f'- **ID (OCR):** {ocr[:160]}')
        md.append(f'- **EN (argos):** {en[:160]}')
        md.append('')
    MD_OUT.write_text('\n'.join(md), encoding='utf-8')
    print(f'Wrote {MD_OUT}')


if __name__ == '__main__':
    main()
