# Working-Tree Baseline — 2026-12-12 (pre governance review)

**Status:** PROTECTIVE SNAPSHOT — do not edit by hand. Any divergence from this state during the governance-review period is a defect to investigate, not a change to accept.

**Captured:** 2026-12-12
**Captured by:** Claude (engineering assistant), at founder instruction 2026-12-12
**Purpose:** fix the exact state of the paused lanyard / cart / carousel work (plus the governance package itself) so that any accidental change during founder review + counsel engagement is detectable.

---

## 1. Git identity at capture

| Field | Value |
|---|---|
| Branch | `main` |
| HEAD commit | `0783a92c0d8d12bc1c95cf0765ddfb74e5b2de83` |
| Remote tracking | `origin/main` — up to date |
| Nothing committed in this session | ☑ confirmed |
| Nothing pushed in this session | ☑ confirmed |

---

## 2. Aggregate verification

Sort-and-sha256 of every file hash below:

```
4ccad82b362bb17de0efcd571c297cab4f25ca874affb9360ce97d526ca56b64
```

Prior aggregate hash (superseded 2026-12-12 after founder-authorised display-only edits to the product page + mock-catalogue):

```
fa1dfdf3b26104734904c5400caa1ef81ff80ad013b683a4d7e64ae3174cc561
```

To verify at a later point, run (from the repo root):

```bash
{ for f in \
  apps/web/__tests__/landing.test.tsx \
  apps/web/package.json \
  "apps/web/src/app/find-products/[productId]/_product-page-client.tsx" \
  "apps/web/src/app/find-products/[productId]/page.tsx" \
  apps/web/src/app/find-products/page.tsx \
  apps/web/src/app/globals.css \
  apps/web/src/components/cart/use-cart-count.ts \
  apps/web/src/components/landing/header.tsx \
  apps/web/src/components/landing/hero.tsx \
  apps/web/src/components/landing/search-card.tsx \
  apps/web/src/lib/im-cart/cart-store.ts \
  apps/web/src/lib/im-cart/cart-types.ts \
  apps/web/src/lib/im-cart/format-price.ts \
  apps/web/src/lib/im-cart/mock-catalogue.ts \
  pnpm-lock.yaml \
  apps/web/__tests__/build-enquiry-message.test.ts \
  apps/web/__tests__/calc-fee.test.ts \
  apps/web/public/brand/product-page-bg.png \
  apps/web/src/app/api/cart-enquiry-submit/route.ts \
  apps/web/src/app/cart/_cart-client.tsx \
  apps/web/src/app/cart/page.tsx \
  apps/web/src/app/checkout/_checkout-client.tsx \
  apps/web/src/app/checkout/page.tsx \
  apps/web/src/components/cart/floating-cart-pill.tsx \
  apps/web/src/components/cart/header-cart-pill.tsx \
  apps/web/src/components/landing/product-marquee.tsx \
  apps/web/src/lib/im-cart/build-enquiry-message.ts \
  apps/web/src/lib/im-cart/calc-fee.ts \
  apps/web/src/lib/im-cart/country-codes.ts \
  apps/web/src/lib/supabase/client.ts \
  apps/web/src/lib/supabase/server.ts; do \
  git hash-object "$f" 2>/dev/null; \
done; } | sort | sha256sum
```

A mismatch means a file in the list has changed since capture. Investigate before accepting the change.

---

## 3. Modified files (15) — tracked, pending staging

Line counts are source lines; `size=` is bytes; hash is `git hash-object` (SHA-1 blob).

| SHA-1 (blob) | Size | Lines | Path |
|---|---:|---:|---|
| `2008824c7a567bbbd7f37b1ae2e61e82657948d7` | 1,077 | 34 | `apps/web/__tests__/landing.test.tsx` |
| `4084e0115a7666f77a21029595d73a6f4f6e8d5f` | 1,121 | 43 | `apps/web/package.json` |
| `63fd1c6309d15cc2f771ffd3eb4c031d97001a97` | 29,616 | 912 | `apps/web/src/app/find-products/[productId]/_product-page-client.tsx` |
| `7f42ee8b6ecfef976bf8fde18d864af0f04ef54b` | 1,703 | 51 | `apps/web/src/app/find-products/[productId]/page.tsx` |
| `1dd36316e2ff5f1e95a5e79bb92d83585226915a` | 10,776 | 272 | `apps/web/src/app/find-products/page.tsx` |
| `f15127912fe8020e0c205a766f7665fab21e5c67` | 2,952 | 124 | `apps/web/src/app/globals.css` |
| `fb2c8e14722f84073e409790480b3aad5894b559` | 561 | 15 | `apps/web/src/components/cart/use-cart-count.ts` |
| `d39f91e97c0e722427ca9321699be891b09f7d47` | 1,733 | 54 | `apps/web/src/components/landing/header.tsx` |
| `cd0f6c1e71c21e7ef750b5a385ecf35ea34cf443` | 2,273 | 53 | `apps/web/src/components/landing/hero.tsx` |
| `546c3e318d2d480539fc7d53ad596c705ffe2775` | 17,662 | 465 | `apps/web/src/components/landing/search-card.tsx` |
| `a0c05531ab7a0126b27c7af9becc0447e496c2cf` | 4,573 | 151 | `apps/web/src/lib/im-cart/cart-store.ts` |
| `153af6234a545d7f6cb71f4241cc438159b0f078` | 3,089 | 100 | `apps/web/src/lib/im-cart/cart-types.ts` |
| `5b9dbc865fdf916c43e9ba44be2e5d88dfba518d` | 1,357 | 36 | `apps/web/src/lib/im-cart/format-price.ts` |
| `f0f24681293ef9620a99c20108082a7ed2f43c51` | 10,223 | 203 | `apps/web/src/lib/im-cart/mock-catalogue.ts` |
| `6f3b29827f7502e4eafa596475f1ec1aaa3fc9ee` | 188,242 | 5,775 | `pnpm-lock.yaml` |

**Diff summary at capture:** 15 files changed, 1,040 insertions(+), 469 deletions(-).

---

## 4. Untracked files (9 single files + 4 directories)

### 4a. Individual untracked files

| SHA-1 (blob) | Size | Lines | Path |
|---|---:|---:|---|
| `e5bbe99a7f6245ce2d7682fea5f05ad4e320272e` | 4,435 | 147 | `apps/web/__tests__/build-enquiry-message.test.ts` |
| `4b35f7832c0c47babf1748bb9c0f5a802c851243` | 6,042 | 194 | `apps/web/__tests__/calc-fee.test.ts` |
| `c4a7fd4115217f3d930921e81406871b5528dbc2` | 1,993,736 | 8,868* | `apps/web/public/brand/product-page-bg.png` |
| `ea199403b9971dcfd133ed0d6a43fee6e174a4af` | 2,613 | 66 | `apps/web/src/components/cart/floating-cart-pill.tsx` |
| `8118dadf21cf8d41fe2498e642ebff468a52c6c2` | 1,363 | 33 | `apps/web/src/components/cart/header-cart-pill.tsx` |
| `c9eac27ab140b067a3330082bb267b5ebe79f74d` | 3,792 | 100 | `apps/web/src/components/landing/product-marquee.tsx` |
| `084f6ca628ee73cc1050ac342f774611faff341a` | 4,405 | 133 | `apps/web/src/lib/im-cart/build-enquiry-message.ts` |
| `e89a43d25cd2c1c4889560d9793401d3bc002d17` | 4,507 | 116 | `apps/web/src/lib/im-cart/calc-fee.ts` |
| `04c1ca13d5824ae19be4efe4ee232733862ea974` | 2,361 | 52 | `apps/web/src/lib/im-cart/country-codes.ts` |

\* PNG — "lines" is a byte-split artefact, size is the authoritative measure.

### 4b. Untracked directories (contents at capture)

**`apps/web/src/app/api/cart-enquiry-submit/`**

| SHA-1 | Size | Lines | Path |
|---|---:|---:|---|
| `d9b5986203edcb2e7b2d26d048bef4bcb2e989f4` | 2,192 | 75 | `apps/web/src/app/api/cart-enquiry-submit/route.ts` |

**`apps/web/src/app/cart/`**

| SHA-1 | Size | Lines | Path |
|---|---:|---:|---|
| `84747cb6308d824fa10cc30138bcfdf124852e0e` | 11,001 | 334 | `apps/web/src/app/cart/_cart-client.tsx` |
| `76b2ec76a6b0780d1f17f89ccc7201b7c79f93b9` | 1,626 | 40 | `apps/web/src/app/cart/page.tsx` |

**`apps/web/src/app/checkout/`**

| SHA-1 | Size | Lines | Path |
|---|---:|---:|---|
| `119a1c2692c6e6dad44962cb7e41824b8db9e6b0` | 17,322 | 420 | `apps/web/src/app/checkout/_checkout-client.tsx` |
| `11bc39ecd591ae2574520a5492038fe6554f5f66` | 1,546 | 39 | `apps/web/src/app/checkout/page.tsx` |

**`apps/web/src/lib/supabase/`**

| SHA-1 | Size | Lines | Path |
|---|---:|---:|---|
| `8fae57a20b34df35ac2388762bddaad302f6f8e4` | 1,884 | 46 | `apps/web/src/lib/supabase/client.ts` |
| `6d87ac9c642a1deb6c7289f7fb5fb16514305c7c` | 1,625 | 44 | `apps/web/src/lib/supabase/server.ts` |

**`docs/governance/`** — new in this session. **Governance documents are permitted to change under direct founder instruction during the review period** (e.g. adding an Activation Certificate, tightening a reversion procedure, correcting cross-references). Such edits do **not** disturb the aggregate hash in §2 above, because §2 fingerprints only the paused engineering work (`apps/web/` modifications + `pnpm-lock.yaml` + the untracked cart/catalogue stack), not the governance docs themselves.

Baseline state of governance docs at latest capture (updated when a governance edit is made under founder direction):

| File | Lines at initial capture 2026-12-12 | Lines after 2026-12-12 tightening |
|---|---:|---:|
| `docs/governance/README.md` | 100 | 123 |
| `docs/governance/44-v1.5-amendment.md` | 222 | 410 |
| `docs/governance/f-decisions-f19-fnew56-fnew63.md` | 328 | 328 |
| `docs/governance/counsel-engagement-brief.md` | 264 | 264 |
| `docs/governance/implementation-sequence.md` | 287 | 287 |
| `docs/governance/working-tree-baseline-2026-12-12.md` | 189 | *this file* |

Why the line-count changes: founder instruction 2026-12-12 asked for (a) an Activation Certificate as the single authoritative activation artefact and (b) a practical reversion procedure. Both edits are inside the amendment + README. The F-decision and implementation-sequence files each have one line edited (§44.F.4 → §44.F.6) to keep cross-references consistent after the §44.F sub-section renumbering; the line-count is unchanged.

---

## 5. Explicit "do-not-touch" rules during governance review

During the period beginning at capture and ending when the founder either (a) signs the §44 v1.5 amendment, (b) declines it, or (c) explicitly re-authorises engineering to resume lanyard work, the following are **not permitted** without a fresh founder instruction:

1. **No edit** to any file in §3 or §4 above (except governance documents under `docs/governance/` directed by the founder).
2. **No `git add`** of the paused lanyard files.
3. **No `git commit`** of any file in this repository.
4. **No `git push`**.
5. **No `git checkout .` / `git restore` / `git stash` / `git reset --hard`** that would alter the paused files.
6. **No `pnpm install`** that would regenerate `pnpm-lock.yaml`.
7. **No run of the dev server that writes to disk** (telemetry, build caches outside `.next/`).
8. **No Supabase credential rotation or project write** against any environment.

If a founder instruction during this period requires an edit to one of these files, the baseline table above is updated at the same time, with a reason + new hash + new date.

---

## 6. Resumption protocol

When the founder authorises engineering to resume (either to finish the paused lanyard task or to begin implementation Phase A), the first action is:

1. Re-run the aggregate verification in §2.
2. If the aggregate hash matches `4ccad82b362bb17de0efcd571c297cab4f25ca874affb9360ce97d526ca56b64`, the baseline is intact and work may resume from the exact state captured here.
3. If it does not match, identify which file(s) diverge using §3 and §4, decide whether the divergence is intentional (and update the baseline) or a defect (and revert before resuming).

---

## 7. Change log

- **2026-12-12 (initial capture)** — Baseline captured by Claude at founder instruction. Aggregate hash `fa1dfdf3…cc561` over 15 modified + 16 untracked paths of the paused engineering work. Status: PROTECTIVE SNAPSHOT.
- **2026-12-12 (governance tightening — line-count update only)** — Governance document line counts updated to reflect the Activation Certificate + reversion-procedure tightening. **Aggregate hash in §2 is unchanged**, because §2 fingerprints only the paused engineering work, not the governance docs.
- **2026-12-12 (founder-authorised display-only edits)** — Founder instruction authorised four display-only extensions on the `/find-products/[productId]` surface: Back-to-directory link above the hero, Arial font throughout the product-page client (SERIF + SANS constants both resolve to Arial), yellow (`#F4C842`) price colour, and three new optional fields on `ImMockProduct` (`stock_count`, `dispatch_time_days`, `own_brand_welcome`) with conditional render on the product page. Two files from §3 updated under this instruction: `_product-page-client.tsx` (hash → `3952404089…`, 893 lines) and `mock-catalogue.ts` (hash → `f0f24681…`, 203 lines; lanyard entry now `stock_status: 'in_stock'` + `stock_count: 184`, dispatch/own-brand deliberately absent). **Aggregate hash superseded `fa1dfdf3…cc561` → `fdcf9218…28cdbe`.** No seller-upload UI, no auth, no payment, no route additions. Governance seal on §44.D UX + §44.E route prohibitions remains in force; only in-scope display primitives inside the already-authorised product-detail surface changed. Gates re-run: typecheck green · vitest 30/30 green · lint still shows only the pre-existing paused `find-products/page.tsx:150` literal-quote error (unchanged) · live probe `/find-products` 200, `/find-products/tool-safety-lanyard-90` 200 with "Back to directory" / "184 in stock" / Arial stack / `#F4C842` present in rendered HTML.
- **2026-12-12 (founder-authorised display-only refine — stock colour split)** — Founder instruction refined the stock-line rendering: "In stock" label coloured green (`#4ADE80`, new `STOCK_GREEN` constant), count number coloured yellow (`BRASS` `#F4C842`), trailing phrase "in stock" removed after the count so the line now reads **● IN STOCK · 184** (green · dot · yellow count) on the lanyard. Sold-out label retains the muted red tone; made-to-order retains muted cream (status-aware colour). One file in §3 updated: `_product-page-client.tsx` (hash → `63fd1c6309…`, 912 lines). **Aggregate hash superseded `fdcf9218…28cdbe` → `4ccad82b…6ca56b64`.** Gates: typecheck green · vitest 30/30 green · live probe HTML contains `#4ADE80` (green "In stock") and `color:#F4C842">184` (yellow count), no "184 in stock" phrase. No scope expansion — the §44.D UX seal still blocks seller intake, auth, payment, and KTP collection.
