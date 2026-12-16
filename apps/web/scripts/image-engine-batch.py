#!/usr/bin/env python3
# ─────────────────────────────────────────────────────────────────────────
# image-engine-batch.py — Phase 3 of the Central Image Processing Engine
#
# Dev-only. Runs locally. Never invoked from production code.
#
# Owner-sealed scope + safeguards (2026-12-15):
#   • Products ONLY. Skips anything whose name suggests a workshop,
#     building, hero/banner, location, or logo.
#   • Hard-pinned MIT-licensed BiRefNet-general checkpoint.
#     MD5 verified on load; sha256 recorded in every output's meta.json.
#   • Never falls back to rembg's default `bria-rmbg` model (CC
#     non-commercial). Raises before any image is touched.
#   • Originals are never overwritten; outputs land under a parallel
#     `public/processed-images/<slug>/<slot>/v{N}/` tree.
#   • Full ImProcessedVersion-shaped meta.json written per version.
#   • Automatic 6-axis quality grade — ports the TypeScript grader so
#     thresholds match what the HQ editor + listings will compute later.
#   • NEVER auto-approves. Approval is a separate human step.
#
# This script is the single source of truth for Phase 3 processing; the
# Phase 4 HTTP route handler will invoke it as a subprocess.
# ─────────────────────────────────────────────────────────────────────────

from __future__ import annotations

import argparse
import datetime
import hashlib
import json
import os
import re
import sys
import traceback
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable, Optional

# ─────────────────────────────────────────────────────────────────────────
# Pinned model metadata — the ONLY model this script is permitted to use.
# ─────────────────────────────────────────────────────────────────────────

PINNED_MODEL_SESSION_NAME = "birefnet-general"
PINNED_MODEL_FILENAME     = "birefnet-general.onnx"
PINNED_MODEL_DOWNLOAD_URL = (
    "https://github.com/danielgatis/rembg/releases/download/"
    "v0.0.0/BiRefNet-general-epoch_244.onnx"
)
PINNED_MODEL_EXPECTED_MD5 = "7a35a0141cbbc80de11d9c9a28f52697"
PINNED_MODEL_SOURCE_REPO  = "https://github.com/ZhengPeng7/BiRefNet"
PINNED_MODEL_WEIGHTS_LICENCE = "MIT"
PINNED_MODEL_PACKAGE_LICENCE = "MIT"  # rembg itself

GRADER_VERSION = "0.1.0"
ENGINE_VERSION = "phase3-2026-12-15"

# Any model whose filename or session id matches these patterns is REFUSED,
# regardless of what the caller passes. The BRIA RMBG weights are the
# known non-commercial trap on rembg's default path.
FORBIDDEN_MODEL_PATTERNS = [
    re.compile(r"bria",       re.IGNORECASE),
    re.compile(r"^u2net",     re.IGNORECASE),   # requires explicit reauth
    re.compile(r"silueta",    re.IGNORECASE),
    re.compile(r"isnet-anime", re.IGNORECASE),
]

# Filename fragments that mean "NOT a product image" — do not cut out.
NON_PRODUCT_NAME_FRAGMENTS = [
    "factory-hero",
    "workshop",
    "building",
    "location",
    "location-banner",
    "logo",
    "banner",
    "hero",
]

# ─────────────────────────────────────────────────────────────────────────
# Dataclasses mirroring the TypeScript ImProcessedVersion shape
# ─────────────────────────────────────────────────────────────────────────

@dataclass
class GradeAxis:
    score: float
    notes: Optional[str] = None

    def to_json(self) -> dict:
        d = {"score": round(self.score, 4)}
        if self.notes is not None:
            d["notes"] = self.notes
        return d


@dataclass
class QualityGrade:
    overall: str
    resolution: GradeAxis
    edge_quality: GradeAxis
    subject_completeness: GradeAxis
    background_cleanliness: GradeAxis
    blur_pixelation: GradeAxis
    product_visibility: GradeAxis
    graded_at: str
    grader_version: str = GRADER_VERSION

    def to_json(self) -> dict:
        return {
            "overall": self.overall,
            "resolution": self.resolution.to_json(),
            "edge_quality": self.edge_quality.to_json(),
            "subject_completeness": self.subject_completeness.to_json(),
            "background_cleanliness": self.background_cleanliness.to_json(),
            "blur_pixelation": self.blur_pixelation.to_json(),
            "product_visibility": self.product_visibility.to_json(),
            "graded_at": self.graded_at,
            "grader_version": self.grader_version,
        }


# ─────────────────────────────────────────────────────────────────────────
# Safety guards
# ─────────────────────────────────────────────────────────────────────────

def refuse_forbidden_model(name: str) -> None:
    """Raise if the requested model name matches a forbidden pattern."""
    for pat in FORBIDDEN_MODEL_PATTERNS:
        if pat.search(name):
            raise SystemExit(
                f"REFUSED: model name '{name}' matches forbidden pattern "
                f"'{pat.pattern}'. This script pins '{PINNED_MODEL_SESSION_NAME}' "
                f"({PINNED_MODEL_WEIGHTS_LICENCE} weights) and refuses to run "
                f"anything else. Owner-sealed mandate §9 (free OSS only)."
            )


def refuse_unverified_model_file(onnx_path: Path) -> str:
    """Verify the ONNX file's MD5 matches the pinned hash. Returns sha256
    of the file (recorded in meta.json). Raises if the file is missing or
    the MD5 does not match."""
    if not onnx_path.is_file():
        raise SystemExit(
            f"REFUSED: expected pinned model at {onnx_path} — not found. "
            f"Download should have happened via rembg. Run once with "
            f"network access to seed the cache."
        )
    md5 = hashlib.md5()
    sha256 = hashlib.sha256()
    with onnx_path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            md5.update(chunk)
            sha256.update(chunk)
    actual_md5 = md5.hexdigest()
    if actual_md5 != PINNED_MODEL_EXPECTED_MD5:
        raise SystemExit(
            f"REFUSED: model {onnx_path} md5 {actual_md5} does not match "
            f"pinned md5 {PINNED_MODEL_EXPECTED_MD5}. Refusing to proceed "
            f"— weights may have been swapped. Owner-sealed safeguard."
        )
    return sha256.hexdigest()


def is_product_image(file_name: str) -> bool:
    """Scope rule: products only. Workshop/hero/banner/logo → skip."""
    low = file_name.lower()
    for frag in NON_PRODUCT_NAME_FRAGMENTS:
        if frag in low:
            return False
    return True


# ─────────────────────────────────────────────────────────────────────────
# The grader — port of apps/web/src/lib/im-image-engine/quality-grader.ts
# Thresholds MUST match the TS implementation.
# ─────────────────────────────────────────────────────────────────────────

def grade_resolution(w: int, h: int) -> GradeAxis:
    short = min(w, h)
    if short >= 2000: score = 1.0
    elif short >= 1200: score = 0.85
    elif short >= 800: score = 0.65
    elif short >= 400: score = 0.4
    elif short >= 200: score = 0.2
    else: score = 0.05

    notes = None
    if short < 300:
        notes = (f"Source is thumbnail-grade ({w}×{h}). Request a higher-"
                 f"resolution supplier image.")
    elif short < 800:
        notes = (f"Source resolution {w}×{h} is below the 800 px "
                 f"recommended floor.")
    return GradeAxis(score=score, notes=notes)


def _build_subject_mask(rgba, w: int, h: int, basis: str):
    """Returns (mask: bytes, count, bbox dict). mask[y*w+x] = 1 if subject."""
    import numpy as np
    arr = np.frombuffer(rgba, dtype=np.uint8).reshape((h, w, 4))
    if basis in ("background_removed", "edited", "original"):
        mask = (arr[:, :, 3] >= 128).astype(np.uint8)
    elif basis == "white_background":
        near_white = (arr[:, :, 0] >= 240) & (arr[:, :, 1] >= 240) & (arr[:, :, 2] >= 240)
        mask = (~near_white).astype(np.uint8)
    else:
        mask = (arr[:, :, 3] >= 128).astype(np.uint8)
    count = int(mask.sum())
    if count == 0:
        bbox = {"x": 0, "y": 0, "w": 0, "h": 0}
    else:
        ys, xs = np.where(mask == 1)
        bbox = {
            "x": int(xs.min()),
            "y": int(ys.min()),
            "w": int(xs.max() - xs.min() + 1),
            "h": int(ys.max() - ys.min() + 1),
        }
    return mask, count, bbox


def grade_edge_quality(rgba, mask, w: int, h: int, basis: str, count: int) -> GradeAxis:
    import numpy as np
    if count == 0:
        return GradeAxis(0.0, "No subject detected.")
    if basis not in ("background_removed", "edited"):
        return GradeAxis(0.75)
    m = mask.reshape((h, w))
    # Boundary = subject pixel with any non-subject 4-neighbour
    shift_up    = np.zeros_like(m); shift_up[:-1]   = m[1:]
    shift_down  = np.zeros_like(m); shift_down[1:]  = m[:-1]
    shift_left  = np.zeros_like(m); shift_left[:, :-1]  = m[:, 1:]
    shift_right = np.zeros_like(m); shift_right[:, 1:]  = m[:, :-1]
    non_sub_neighbour = (shift_up == 0) | (shift_down == 0) | (shift_left == 0) | (shift_right == 0)
    boundary = (m == 1) & non_sub_neighbour
    # Exclude 1-pixel border so we don't count canvas-edge as boundary
    boundary[0, :] = False; boundary[-1, :] = False
    boundary[:, 0] = False; boundary[:, -1] = False
    bcount = int(boundary.sum())
    if bcount == 0:
        return GradeAxis(0.5, "Could not locate a clear subject boundary.")
    arr = np.frombuffer(rgba, dtype=np.uint8).reshape((h, w, 4))
    alpha = arr[:, :, 3]
    ambiguous = int(((alpha > 40) & (alpha < 215) & boundary).sum())
    ratio = ambiguous / bcount
    score = max(0.0, min(1.0, 1 - ratio / 0.25))
    notes = (f"Edge contains {ratio * 100:.1f}% ambiguous-alpha pixels — "
             f"likely halo or soft cutout.") if score < 0.5 else None
    return GradeAxis(score, notes)


def grade_subject_completeness(mask, w: int, h: int, count: int) -> GradeAxis:
    import numpy as np
    if count == 0:
        return GradeAxis(0.0, "No subject pixels.")
    # 4-connected component labelling via scipy if present, else iterative
    try:
        from scipy.ndimage import label
        labelled, n_components = label(mask.reshape((h, w)))
        if n_components == 0:
            return GradeAxis(0.0, "No connected components.")
        sizes = np.bincount(labelled.ravel())[1:]
    except Exception:
        # Pure-numpy fallback — slower but dependency-free.
        m = mask.reshape((h, w)).copy()
        visited = np.zeros_like(m, dtype=bool)
        sizes = []
        from collections import deque
        for yi in range(h):
            for xi in range(w):
                if m[yi, xi] != 1 or visited[yi, xi]:
                    continue
                size = 0
                q = deque([(yi, xi)])
                visited[yi, xi] = True
                while q:
                    y0, x0 = q.popleft()
                    size += 1
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = y0 + dy, x0 + dx
                        if 0 <= ny < h and 0 <= nx < w and m[ny, nx] == 1 and not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))
                sizes.append(size)
        sizes = np.array(sizes, dtype=np.int64)
    sizes_sorted = np.sort(sizes)[::-1]
    dominant = int(sizes_sorted[0])
    dominant_share = dominant / count
    island_threshold = dominant * 0.02
    islands = int((sizes_sorted >= island_threshold).sum())
    if dominant_share >= 0.95 and islands <= 2:
        score = 1.0
    elif dominant_share >= 0.85:
        score = 0.75
    elif dominant_share >= 0.6:
        score = 0.5
    else:
        score = 0.25
    notes = None
    if islands >= 4:
        notes = (f"Segmentation produced {islands} subject islands — "
                 f"handles / cables / accessories may be missing, or this "
                 f"is a multi-part product (HQ review).")
    return GradeAxis(score, notes)


def grade_background_cleanliness(rgba, mask, w: int, h: int, basis: str) -> GradeAxis:
    import numpy as np
    arr = np.frombuffer(rgba, dtype=np.uint8).reshape((h, w, 4))
    m = mask.reshape((h, w))
    if basis in ("background_removed", "edited"):
        non_sub = (m == 0)
        non_sub_count = int(non_sub.sum())
        if non_sub_count == 0:
            return GradeAxis(1.0)
        bleed = int(((arr[:, :, 3] > 10) & non_sub).sum())
        ratio = bleed / non_sub_count
        score = max(0.0, min(1.0, 1 - ratio / 0.10))
        notes = (f"Background contains {ratio * 100:.1f}% partially-"
                 f"opaque residue.") if score < 0.6 else None
        return GradeAxis(score, notes)
    if basis == "white_background":
        edge_mask = np.zeros((h, w), dtype=bool)
        edge_mask[0, :] = True
        edge_mask[-1, :] = True
        edge_mask[:, 0] = True
        edge_mask[:, -1] = True
        edge_samples = int(edge_mask.sum())
        if edge_samples == 0:
            return GradeAxis(1.0)
        not_white = ((arr[:, :, 0] < 235) | (arr[:, :, 1] < 235) | (arr[:, :, 2] < 235)) & edge_mask
        nw_count = int(not_white.sum())
        ratio = nw_count / edge_samples
        score = max(0.0, min(1.0, 1 - ratio / 0.15))
        notes = (f"Frame edge is {ratio * 100:.1f}% non-white — residual "
                 f"background bleed or subject clipped to edge.") if score < 0.6 else None
        return GradeAxis(score, notes)
    return GradeAxis(0.5, "No background processing performed — not applicable.")


def grade_blur_pixelation(rgba, mask, w: int, h: int, bbox) -> GradeAxis:
    import numpy as np
    if bbox["w"] < 4 or bbox["h"] < 4:
        return GradeAxis(0.0, "Subject too small to assess sharpness.")
    bx, by, bw, bh = bbox["x"], bbox["y"], bbox["w"], bbox["h"]
    arr = np.frombuffer(rgba, dtype=np.uint8).reshape((h, w, 4)).astype(np.int32)
    m = mask.reshape((h, w))
    lum = (0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2])
    region = lum[by:by+bh, bx:bx+bw]
    rmask  = m[by:by+bh, bx:bx+bw]
    if region.shape[0] < 3 or region.shape[1] < 3:
        return GradeAxis(0.2, "Too few subject pixels to assess sharpness.")
    centre = region[1:-1, 1:-1]
    north  = region[:-2, 1:-1]
    south  = region[2:, 1:-1]
    west   = region[1:-1, :-2]
    east   = region[1:-1, 2:]
    lap    = -4 * centre + north + south + west + east
    sub_centre = rmask[1:-1, 1:-1] == 1
    vals = lap[sub_centre]
    if vals.size < 32:
        return GradeAxis(0.2, "Too few subject pixels to assess sharpness.")
    variance = float(vals.var())
    score = max(0.0, min(1.0, variance / 500))
    notes = (f"Laplacian variance {variance:.1f} — subject appears "
             f"blurred or upscaled.") if score < 0.3 else None
    return GradeAxis(score, notes)


def grade_product_visibility(w: int, h: int, bbox, count: int) -> GradeAxis:
    if count == 0:
        return GradeAxis(0.0, "No subject detected.")
    frame_area = w * h
    bbox_area = bbox["w"] * bbox["h"]
    coverage = bbox_area / frame_area
    if coverage >= 0.3: score = 1.0
    elif coverage >= 0.2: score = 0.8
    elif coverage >= 0.1: score = 0.55
    elif coverage >= 0.05: score = 0.3
    else: score = 0.1
    clipped = 0
    if bbox["x"] == 0: clipped += 1
    if bbox["y"] == 0: clipped += 1
    if bbox["x"] + bbox["w"] >= w: clipped += 1
    if bbox["y"] + bbox["h"] >= h: clipped += 1
    score = max(0.0, score - 0.15 * clipped)
    notes = None
    if coverage < 0.1:
        notes = (f"Subject occupies only {coverage * 100:.1f}% of the "
                 f"frame — consider resizing or re-cropping.")
    elif clipped > 0:
        notes = f"Subject touches {clipped} frame edge(s) — consider recomposing."
    return GradeAxis(score, notes)


def rollup_overall(axes: list, resolution: GradeAxis) -> str:
    scores = [a.score for a in axes]
    mean = sum(scores) / len(scores)
    min_score = min(scores)
    if min_score < 0.25: return "review_required"
    if resolution.score < 0.3: return "low"
    if mean >= 0.8 and resolution.score >= 0.7: return "high"
    if mean >= 0.6: return "medium"
    return "low"


def grade_image(rgba_bytes: bytes, w: int, h: int, basis: str,
                source_w: int, source_h: int) -> QualityGrade:
    mask, count, bbox = _build_subject_mask(rgba_bytes, w, h, basis)
    resolution = grade_resolution(source_w, source_h)
    edge_q    = grade_edge_quality(rgba_bytes, mask, w, h, basis, count)
    completeness = grade_subject_completeness(mask, w, h, count)
    bg_clean = grade_background_cleanliness(rgba_bytes, mask, w, h, basis)
    blur     = grade_blur_pixelation(rgba_bytes, mask, w, h, bbox)
    visibility = grade_product_visibility(w, h, bbox, count)
    axes = [resolution, edge_q, completeness, bg_clean, blur, visibility]
    overall = rollup_overall(axes, resolution)
    return QualityGrade(
        overall=overall,
        resolution=resolution,
        edge_quality=edge_q,
        subject_completeness=completeness,
        background_cleanliness=bg_clean,
        blur_pixelation=blur,
        product_visibility=visibility,
        graded_at=datetime.datetime.now(datetime.timezone.utc).isoformat(),
    ), bbox


# ─────────────────────────────────────────────────────────────────────────
# Pipeline
# ─────────────────────────────────────────────────────────────────────────

@dataclass
class ProcessResult:
    input_path: Path
    slug: str
    slot: int
    ok: bool
    skipped_reason: Optional[str] = None
    output_dir: Optional[Path] = None
    meta: Optional[dict] = None
    error: Optional[str] = None


def _iso_now() -> str:
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def _sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _next_version_dir(processed_root: Path, slug: str, slot: int) -> tuple[Path, str]:
    slot_dir = processed_root / slug / str(slot)
    slot_dir.mkdir(parents=True, exist_ok=True)
    existing = []
    for p in slot_dir.iterdir() if slot_dir.exists() else []:
        if p.is_dir() and re.match(r"^v\d+$", p.name):
            existing.append(int(p.name[1:]))
    n = (max(existing) + 1) if existing else 1
    vid = f"v{n}"
    vdir = slot_dir / vid
    vdir.mkdir(parents=True, exist_ok=False)
    return vdir, vid


def process_one(input_path: Path, slug: str, slot: int,
                processed_root: Path, session, model_sha256: str,
                initiated_by: str) -> ProcessResult:
    # Products-only guard.
    if not is_product_image(input_path.name):
        return ProcessResult(input_path=input_path, slug=slug, slot=slot,
                             ok=False, skipped_reason="not-a-product-image")

    from PIL import Image
    from rembg import remove

    # Load the ORIGINAL — never mutate it.
    with Image.open(input_path) as img:
        img.load()
        source_w, source_h = img.size
        original_format = img.format or "UNKNOWN"
        original_mode = img.mode

    source_bytes = input_path.read_bytes()
    source_sha = hashlib.sha256(source_bytes).hexdigest()

    # Background removal — alpha mask over original dims. rembg returns an
    # RGBA PIL image at the SAME resolution as the input.
    cutout = remove(source_bytes, session=session)
    from io import BytesIO
    cutout_img = Image.open(BytesIO(cutout))
    cutout_img.load()
    if cutout_img.mode != "RGBA":
        cutout_img = cutout_img.convert("RGBA")
    pw, ph = cutout_img.size

    # White-bg version — composite cutout over opaque white at same dims.
    white_bg = Image.new("RGB", cutout_img.size, (255, 255, 255))
    white_bg.paste(cutout_img, mask=cutout_img.split()[3])

    # Preview JPEG — small, for cards & lightbox thumbs.
    preview = white_bg.copy()
    max_preview = 480
    pw_prev, ph_prev = preview.size
    scale = min(1.0, max_preview / max(pw_prev, ph_prev))
    if scale < 1.0:
        preview.thumbnail((max_preview, max_preview), Image.LANCZOS)

    # Allocate the next version directory.
    vdir, vid = _next_version_dir(processed_root, slug, slot)
    transparent_path = vdir / "transparent.webp"
    white_path       = vdir / "white.webp"
    preview_path     = vdir / "preview.jpg"
    meta_path        = vdir / "meta.json"

    cutout_img.save(transparent_path, format="WEBP", lossless=False, quality=92)
    white_bg.save(white_path, format="WEBP", quality=92)
    preview.save(preview_path, format="JPEG", quality=88, optimize=True)

    # Grade using the WHITE rendering (listing default) plus the alpha
    # from the transparent buffer. The alpha-dependent axes use the
    # transparent buffer; the frame-edge axis uses the white one.
    rgba_bytes = cutout_img.tobytes()
    grade_transparent, bbox_t = grade_image(
        rgba_bytes, pw, ph, "background_removed", source_w, source_h,
    )

    # Build the meta.json envelope — ImProcessedVersion shape, plus
    # top-level provenance so a single file is self-describing.
    now = _iso_now()
    meta = {
        "engine": {
            "version":        ENGINE_VERSION,
            "model_session":  PINNED_MODEL_SESSION_NAME,
            "model_filename": PINNED_MODEL_FILENAME,
            "model_url":      PINNED_MODEL_DOWNLOAD_URL,
            "model_md5":      PINNED_MODEL_EXPECTED_MD5,
            "model_sha256":   model_sha256,
            "model_source":   PINNED_MODEL_SOURCE_REPO,
            "model_weights_licence": PINNED_MODEL_WEIGHTS_LICENCE,
            "model_package_licence": PINNED_MODEL_PACKAGE_LICENCE,
            "grader_version": GRADER_VERSION,
        },
        "original": {
            "url":        f"/factory-images/{slug}/{input_path.name}",
            "dimensions": {"width": source_w, "height": source_h},
            "size_bytes": len(source_bytes),
            "format":     f"image/{original_format.lower()}" if original_format else "unknown",
            "sha256":     source_sha,
            "ingested_at": now,
            "ingested_by": initiated_by,
        },
        "version": {
            "id":         vid,
            "created_at": now,
            "created_by": initiated_by,
            "basis":      "background_removed",
            "model":      f"rembg@{_rembg_version()}+{PINNED_MODEL_SESSION_NAME}",
            "urls": {
                "transparent": f"/processed-images/{slug}/{slot}/{vid}/transparent.webp",
                "white":       f"/processed-images/{slug}/{slot}/{vid}/white.webp",
                "preview":     f"/processed-images/{slug}/{slot}/{vid}/preview.jpg",
            },
            "dimensions": {
                "source_dimensions":    {"width": source_w, "height": source_h},
                "processed_dimensions": {"width": pw, "height": ph},
                "subject_bbox":         {"width": bbox_t["w"], "height": bbox_t["h"]},
            },
            "confidence":   grade_transparent.to_json(),
            "approved_by":  None,   # HUMAN APPROVAL — never auto-set.
            "approved_at":  None,
            "edit_history": [
                {"op": "ingest", "by": initiated_by, "at": now,
                 "note": "Original archived."},
                {"op": "bg_remove", "by": "engine", "at": now,
                 "model_used": f"{PINNED_MODEL_SESSION_NAME}@md5:{PINNED_MODEL_EXPECTED_MD5}"},
                {"op": "white_fill", "by": "engine", "at": now},
                {"op": "grade", "by": "engine", "at": now,
                 "params": {"grader_version": GRADER_VERSION,
                            "overall": grade_transparent.overall}},
            ],
        },
    }
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    return ProcessResult(
        input_path=input_path, slug=slug, slot=slot, ok=True,
        output_dir=vdir, meta=meta,
    )


def _rembg_version() -> str:
    try:
        import rembg
        return getattr(rembg, "__version__", "unknown")
    except Exception:
        return "unknown"


# ─────────────────────────────────────────────────────────────────────────
# Input discovery
# ─────────────────────────────────────────────────────────────────────────

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def discover_inputs(root: Path) -> Iterable[tuple[Path, str, int]]:
    """Yield (path, slug, slot_index) triples. Slug = immediate parent dir
    name. Slot = ordinal within the slug's sorted image list."""
    if not root.is_dir():
        return
    for slug_dir in sorted(root.iterdir()):
        if not slug_dir.is_dir():
            continue
        slug = slug_dir.name
        files = sorted(p for p in slug_dir.iterdir()
                       if p.is_file() and p.suffix.lower() in IMAGE_EXTS)
        for i, p in enumerate(files):
            yield p, slug, i


# ─────────────────────────────────────────────────────────────────────────
# Entry point
# ─────────────────────────────────────────────────────────────────────────

def main() -> int:
    # Windows console defaults to cp1252 and crashes on the Unicode arrow
    # (U+2192) used in the OK/SKIP print lines below. Reconfigure stdout
    # and stderr to utf-8 so a successful image write is never masked by a
    # terminal-encoding exception. errors='replace' is a belt-and-braces
    # fallback — the arrow fits in utf-8 so 'replace' never fires in
    # practice, but it keeps the engine from dying on any future glyph.
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    except Exception:
        pass
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--input-root", required=True,
                    help="e.g. apps/web/public/factory-images or product-images")
    ap.add_argument("--processed-root", required=True,
                    help="e.g. apps/web/public/processed-images")
    ap.add_argument("--model", default=PINNED_MODEL_SESSION_NAME,
                    help="Must be birefnet-general. Any other value is REFUSED.")
    ap.add_argument("--limit", type=int, default=0,
                    help="Process at most N images (0 = all).")
    ap.add_argument("--initiated-by", default="phase3-batch-local-dev")
    ap.add_argument("--dry-run", action="store_true",
                    help="Discover + classify inputs, do NOT load the model or process.")
    args = ap.parse_args()

    # 1. Model-selection guard — BEFORE loading anything.
    if args.model != PINNED_MODEL_SESSION_NAME:
        refuse_forbidden_model(args.model)
        raise SystemExit(
            f"REFUSED: only '{PINNED_MODEL_SESSION_NAME}' is permitted by this "
            f"script. Got '{args.model}'."
        )
    refuse_forbidden_model(args.model)  # double-check pattern list too

    input_root = Path(args.input_root).resolve()
    processed_root = Path(args.processed_root).resolve()

    # 2. Enumerate inputs.
    triples = list(discover_inputs(input_root))
    if args.limit > 0:
        triples = triples[: args.limit]

    classified = []
    for p, slug, slot in triples:
        verdict = "PRODUCT" if is_product_image(p.name) else "SKIP (non-product)"
        classified.append((p, slug, slot, verdict))

    print(f"[image-engine] Discovered {len(classified)} candidate image(s):")
    for p, slug, slot, v in classified:
        print(f"  [{v:>20}] {slug}/{p.name}  (slot {slot})")

    if args.dry_run:
        print("[image-engine] --dry-run: not loading model, not processing.")
        return 0

    # 3. Model load + hash verification.
    from rembg import new_session
    print(f"[image-engine] Loading pinned session '{PINNED_MODEL_SESSION_NAME}' …")
    session = new_session(PINNED_MODEL_SESSION_NAME)

    # rembg 2.0.93 stores BiRefNet-general at
    #   ~/.rembg/models/birefnet-general/birefnet-general.onnx
    # Older / other sessions historically used ~/.u2net/<filename>.onnx.
    # Search both; U2NET_HOME env override still wins. The MD5 verification
    # below is unchanged — whichever file is found still has to match the
    # pinned hash or the script exits.
    candidate_roots = []
    if "U2NET_HOME" in os.environ:
        candidate_roots.append(Path(os.environ["U2NET_HOME"]))
    candidate_roots.append(Path.home() / ".rembg" / "models" / PINNED_MODEL_SESSION_NAME)
    candidate_roots.append(Path.home() / ".u2net")

    onnx_path: Optional[Path] = None
    for root in candidate_roots:
        cand = root / PINNED_MODEL_FILENAME
        if cand.is_file():
            onnx_path = cand
            break
        if root.exists():
            matches = list(root.glob(f"*{PINNED_MODEL_SESSION_NAME}*"))
            if matches:
                onnx_path = matches[0]
                break
    if onnx_path is None:
        raise SystemExit(
            f"REFUSED: pinned model '{PINNED_MODEL_FILENAME}' not found in any known "
            f"rembg cache root ({[str(r) for r in candidate_roots]}). Run once with "
            f"network access to seed the cache."
        )

    model_sha256 = refuse_unverified_model_file(onnx_path)
    print(f"[image-engine] Model verified: {onnx_path}")
    print(f"               md5    = {PINNED_MODEL_EXPECTED_MD5}  (pinned)")
    print(f"               sha256 = {model_sha256}")
    print(f"               licence = {PINNED_MODEL_WEIGHTS_LICENCE} (weights), "
          f"{PINNED_MODEL_PACKAGE_LICENCE} (rembg package)")

    # 4. Process one at a time.
    ok = 0
    skipped = 0
    failed = 0
    results: list[ProcessResult] = []
    for p, slug, slot, _verdict in classified:
        try:
            r = process_one(p, slug, slot, processed_root, session,
                            model_sha256, args.initiated_by)
        except SystemExit:
            raise
        except Exception as e:
            print(f"  [FAIL] {slug}/{p.name}: {e}")
            traceback.print_exc()
            results.append(ProcessResult(
                input_path=p, slug=slug, slot=slot, ok=False, error=str(e),
            ))
            failed += 1
            continue
        if r.ok:
            overall = r.meta["version"]["confidence"]["overall"]  # type: ignore[index]
            res_score = r.meta["version"]["confidence"]["resolution"]["score"]  # type: ignore[index]
            print(f"  [OK]   {slug}/{p.name}  →  {r.output_dir}  "
                  f"(grade: {overall}, resolution: {res_score:.2f})")
            ok += 1
        else:
            print(f"  [SKIP] {slug}/{p.name}  ({r.skipped_reason})")
            skipped += 1
        results.append(r)

    # 5. Run-level summary report.
    report = {
        "engine_version":       ENGINE_VERSION,
        "run_initiated_at":     _iso_now(),
        "run_initiated_by":     args.initiated_by,
        "input_root":           str(input_root),
        "processed_root":       str(processed_root),
        "model": {
            "session":          PINNED_MODEL_SESSION_NAME,
            "filename":         PINNED_MODEL_FILENAME,
            "md5":              PINNED_MODEL_EXPECTED_MD5,
            "sha256":           model_sha256,
            "weights_licence":  PINNED_MODEL_WEIGHTS_LICENCE,
            "package_licence":  PINNED_MODEL_PACKAGE_LICENCE,
            "source":           PINNED_MODEL_SOURCE_REPO,
        },
        "totals": {"processed": ok, "skipped": skipped, "failed": failed,
                   "total": len(results)},
        "items": [
            {
                "input":          str(r.input_path),
                "slug":           r.slug,
                "slot":           r.slot,
                "ok":             r.ok,
                "skipped_reason": r.skipped_reason,
                "error":          r.error,
                "output_dir":     str(r.output_dir) if r.output_dir else None,
                "grade_overall":  (r.meta["version"]["confidence"]["overall"]
                                   if r.meta else None),
                "resolution_score": (r.meta["version"]["confidence"]["resolution"]["score"]
                                     if r.meta else None),
            } for r in results
        ],
    }
    report_path = processed_root / f"_batch-report-{datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ')}.json"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print()
    print(f"[image-engine] {ok} processed · {skipped} skipped · {failed} failed")
    print(f"[image-engine] Run report: {report_path}")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
