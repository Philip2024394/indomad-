# Stage 3 — Tesseract.js vs vision-model comparison on 4 difficult images

Generated 2026-12-14 as part of the HQ image-translation research cycle.
Owner directive: "Compare selected difficult images against a vision model."

The vision read was performed by Claude (this conversation) on the actual JPG
files in `apps/web/public/product-images/`. No images were modified. No third-party
vision API was called. This is an in-conversation baseline — a production
vision stack (Google Cloud Vision, GPT-4V, or the Anthropic API) would need
separate authorisation + benchmark run before costings are final.

## Methodology
- Picked the 4 lowest-confidence images from the Stage 1 Tesseract.js run.
- For each: Claude's vision read vs. stored OCR + argos translation.
- Judged on three axes: **headline recognition**, **Indonesian body-copy
  capture**, **brand/badge detection accuracy**.

## Results

### 1. socket-and-drill-bit-kit-53pc-quarter-inch/1.jpg (Tesseract conf 19.9)

| Element | Vision read | Tesseract.js + argos | Verdict |
|---|---|---|---|
| Headline | `"53PCS"` | `"LI 53PCS Leth"` | OCR partial |
| Indonesian tagline | `"Lebih kuat untuk membongkar ban"` → "Stronger for dismantling tyres" | *(missed entirely)* | **OCR miss** |
| Brand "Mall" | present | *(missed)* | **OCR miss** |
| Brand "ISKU" | **present** | *(missed)* | **OCR miss — brand flag DID NOT FIRE** |
| Technical labels (PH1/PH2/T15 etc.) | readable | garbage (`"FT A HOROR"`, `"RAAAARAARAEEE"`) | **OCR fail** |

**Note**: brand-flag false negative. ISKU logo is visually clear but
stylized enough that Tesseract didn't register it as text. A flagging
layer that depends only on OCR output will miss these cases.

### 2. adjustable-digital-soldering-iron-60w/4.jpg (Tesseract conf 45)

| Element | Vision read | Tesseract.js + argos | Verdict |
|---|---|---|---|
| Headline | `"PANAS CEPAT SOLDER / LEBIH EFISIEN"` → "Fast-heating solder, more efficient" | OCR: `"PANASICEPAT SOLDER / LEBIHSEFISIEN"` → EN: `"HOLD _"` | **argos meaning lost** |
| Spec pill 1 | `"110W / 180°C - 500°"` | captured as `"[now 124] 180°C - 500°"` | OCR partial |
| Spec pill 2 | `"60W / 250°C - 500°"` | captured correctly | OCR OK |

**Note**: argos output `"HOLD _"` for a product value proposition is
completely wrong. Losing spaces in OCR cascades into total translation
failure. This is the most common Tesseract failure mode on these images
(stylized logos drop inter-word whitespace).

### 3. hex-key-set-9pc-s2-steel-ball-point/2.jpg (Tesseract conf 48)

| Element | Vision read | Tesseract.js + argos | Verdict |
|---|---|---|---|
| Headline | `"High Hardness"` (English) | `"High Hardness"` + noise tokens | OCR OK |
| Rest of image | pure visual (flames, cracked concrete) | garbage tokens from texture | harmless noise |

**Note**: This image is actually the easiest case — English headline,
pass-through through argos. Noise tokens are easy for a human editor
to delete. The conf 48 score was depressed by visual-noise tokens, not
by the actual text.

### 4. digital-clamp-multimeter-600a-ncv/1.jpg (Tesseract conf 54.4)

| Element | Vision read | Tesseract.js + argos | Verdict |
|---|---|---|---|
| Headline | `"Digital Clamp Multimeter"` | captured | OCR OK |
| Brand badges | `"Mall"` + `"ISKU"` | both captured | **brand flag FIRED correctly** |
| Pill 1 | `"Anti-bakar cerdas"` → "Smart anti-burn" | *(missed)* | **OCR miss** |
| Pill 2 | `"Presisi tinggi"` → "High precision" | *(missed)* | **OCR miss** |
| Pill 3 | `"Pengukuran NCV"` → "NCV measurement" | *(missed)* | **OCR miss** |
| Device face labels | `COM, 600V, OFF, 200/600A, NCV, HOLD, 0.00` | partially captured | OCR partial |

**Note**: White-on-green pill-shaped marketing badges (a common pattern
on Indonesian marketplace product images) are Tesseract's weakest
case. Three key Indonesian value propositions lost. Vision model
reads them instantly.

## Overall observations

- **Tesseract.js reliably captures**: paragraph-form Indonesian copy on
  plain backgrounds, product names, numeric specs, model codes.
- **Tesseract.js reliably misses**: stylized brand logos, white-on-colour
  pill badges, text burnt into product packaging, headline text with
  decorative letter spacing.
- **argos propagates OCR failure**: when Tesseract drops spaces or
  produces artifacts, argos either passes the garbled token through
  or substitutes nonsense ("True Effective Streets" for "Tegangan
  Efektif Sejati").
- **argos propagates OCR success**: on clean OCR captures (longer
  paragraphs), argos produces usable draft-quality EN translations
  that a human editor can polish rather than author from scratch.

## Implication for the HQ editor UX

The pipeline is useful for **draft generation**, not for publication:

1. Run OCR → show the admin the detected text boxes **with confidence
   scores** so they can tell at a glance what's trustworthy.
2. Show the argos draft translation side-by-side with the detected
   text — label it "machine draft, human must approve".
3. Allow the admin to **type over** a detected text box (a vision
   model can supplement what OCR missed; the admin can add it).
4. Flag — never remove — brand tokens. Our current flag logic must
   be acknowledged as **best-effort only**: it will miss stylized
   logos unless we layer a vision pass on top.
5. Preserve both the original image and the saved edited image on
   disk; store (original_text, machine_translation, human_edit,
   saved_by, saved_at, flagged_for_review) in audit log.

## Recommendation on production OCR engine

Given this comparison, the honest production decision is:

- **For MVP / low-volume**: Tesseract.js is adequate if each image
  flows through an admin editor who can correct missed pill badges
  and brand mentions. The 25-image benchmark cost ~19 s CPU time
  per batch — call that free.
- **For bulk re-OCR (whole catalogue)**: a cloud vision API is worth
  the ~$0.002 per image because it catches the marketing pill badges
  and brand logos that Tesseract misses. At catalogue scale of (say)
  10,000 images this is ~$20 one-off.
- **argos-translate** as the translation step is draft-quality only.
  The admin UX needs to make that honest; do not auto-publish. For
  higher-quality draft translation the DeepL API is the obvious
  upgrade (~$20/month starter).

**Not making this decision for the owner.** This report just records the
evidence collected on 2026-12-14. Final engine choice belongs to Phil
in the separate production-persistence + auth planning session.
