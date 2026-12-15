// src/lib/im-variants/matrix-to-group-adapter.ts
//
// ─────────────────────────────────────────────────────────────────────────
// Adapter: ImVariantMatrix → ImVariantGroup (flattened-row view).
//
// Owner directive (Phase 2C, 2026-12-14):
//   "Display only valid combinations from the persisted matrix. Preserve
//    original variant identity and axis values. Do not fabricate prices,
//    stock, availability or combinations."
//
// The product-page client was written against the single-axis
// `ImVariantGroup` shape. Rather than rebuilding the renderer from
// scratch for multi-axis products, this adapter turns each source-
// observed combination into one `ImVariantRow` whose `name` is a
// composite of the selected axis values' customer labels (e.g.
// `"Black · M"`). The group's `label` becomes the join of axis
// customer labels (e.g. `"Colour · Size"`).
//
// Properties (honesty invariants):
//
//   1. Row count equals matrix.combinations.length — NO Cartesian fill,
//      NO row synthesis beyond what the source declared.
//   2. Every row id is a source variant id (the combination.id).
//   3. price_minor_override + stock_count pass through verbatim; `null`
//      stays `null`. The renderer's own formatters still gate currency
//      display on the parent product's price_basis.
//   4. Unresolved axis labels pass through source → customer unchanged
//      (per owner P2C.4: "Retain unknown labels unchanged"). The adapter
//      does NOT suppress unresolved axes — doing so would collapse
//      visually-distinct combinations and mislead the buyer.
//   5. Image preference order for a row: combination.image_url, else the
//      image_url attached to the FIRST non-null axis value in the
//      combination (axis order preserved). Still gated by image-rights
//      review at the publication layer — this adapter only reports.
//   6. The returned group is a plain object matching ImVariantGroup —
//      adding new fields would break the existing renderer's
//      Readonly<ImVariantRow> consumers.
// ─────────────────────────────────────────────────────────────────────────

import type { ImVariantAxis } from './axes';
import type {
  ImVariantAxisDescriptor,
  ImVariantAxisValue,
  ImVariantCombination,
  ImVariantMatrix,
} from './matrix-types';
import type { ImVariantGroup, ImVariantRow } from './types';

/** Visible separator between axis values in a composite row name.
 *  Chosen to be visually distinct from colon/space and to survive
 *  whitespace collapse in the renderer. */
const AXIS_JOIN = ' · ';

/** Resolve the axis value descriptor for a given axis + value id.
 *  Returns null when the combination references an unknown value — the
 *  validator should have caught this upstream, but guard defensively so
 *  the renderer never crashes on bad data. */
function lookupAxisValue(
  axis: ImVariantAxisDescriptor,
  valueId: string | undefined,
): ImVariantAxisValue | null {
  if (typeof valueId !== 'string') return null;
  const v = axis.values.find((x) => x.id === valueId);
  return v ?? null;
}

/** Pick the best image URL for a combination row, honouring:
 *    1. The combination's own image_url (if present).
 *    2. Else the image_url attached to the first selected axis value
 *       whose descriptor has one (in axis order).
 *  Returns `null` when neither path yields one. No fabrication. */
function pickRowImage(
  matrix: ImVariantMatrix,
  combo: ImVariantCombination,
): string | null {
  if (typeof combo.image_url === 'string' && combo.image_url.length > 0) {
    return combo.image_url;
  }
  for (const axis of matrix.axes) {
    const valueId = combo.axis_values[axis.key];
    const v = lookupAxisValue(axis, valueId);
    if (v && typeof v.image_url === 'string' && v.image_url.length > 0) {
      return v.image_url;
    }
  }
  return null;
}

/** Build the composite row name from the combination's axis selections.
 *  Order matches `matrix.axes`; values that fail to resolve are dropped
 *  rather than inserted as empty strings (defensive — validator should
 *  have caught, but renderer stays honest even if it didn't). */
function buildCompositeName(
  matrix: ImVariantMatrix,
  combo: ImVariantCombination,
): string {
  const parts: string[] = [];
  for (const axis of matrix.axes) {
    const valueId = combo.axis_values[axis.key];
    const v = lookupAxisValue(axis, valueId);
    if (v) parts.push(v.name_customer);
  }
  if (parts.length === 0) {
    // Defensive fallback — pass the combination id through so the row is
    // still distinguishable rather than rendering as an empty string.
    return combo.id;
  }
  return parts.join(AXIS_JOIN);
}

/** Build the group label (shown above the picker) from the axes'
 *  customer labels. `"Colour"`, `"Colour · Size"`, `"Colour · Size · Material"` … */
function buildGroupLabel(matrix: ImVariantMatrix): string {
  return matrix.axes.map((a) => a.label_customer).join(AXIS_JOIN);
}

/** Pick the primary axis enum for the group. Single-axis → the sole
 *  axis. Multi-axis → the first axis. Used only for `ImVariantRow.axis`
 *  to satisfy the enum type; the composite name is what the renderer
 *  actually displays. */
function pickPrimaryAxis(matrix: ImVariantMatrix): ImVariantAxis {
  return matrix.axes[0]!.key;
}

/** Pick the `template_key` for the resulting group. Single-axis → that
 *  axis's template. Multi-axis → first axis whose `template_key` is set
 *  (typically the size axis). */
function pickTemplateKey(matrix: ImVariantMatrix): string | null {
  for (const axis of matrix.axes) {
    if (typeof axis.template_key === 'string' && axis.template_key.length > 0) {
      return axis.template_key;
    }
  }
  return null;
}

export interface MatrixAdapterResult {
  /** Flattened group ready to drop into the existing renderer. */
  readonly group: ImVariantGroup;
  /** Original axis descriptors, for callers that want to render an
   *  axis legend above the flattened rows. */
  readonly axes: ReadonlyArray<ImVariantAxisDescriptor>;
  /** Source-provenance pass-through (lets HQ-facing surfaces surface
   *  `unresolved_axis_keys` without digging into the matrix again). */
  readonly source_provenance: ImVariantMatrix['source_provenance'];
}

/**
 * Convert an `ImVariantMatrix` into an `ImVariantGroup`-shaped payload
 * that the existing single-axis renderer can consume. Pure; safe to
 * memo at the component top.
 */
export function matrixToGroup(matrix: ImVariantMatrix): MatrixAdapterResult {
  const primaryAxis = pickPrimaryAxis(matrix);
  const templateKey = pickTemplateKey(matrix);

  const rows: ImVariantRow[] = matrix.combinations.map((c) => ({
    id: c.id,
    name: buildCompositeName(matrix, c),
    axis: primaryAxis,
    price_minor_override: c.price_minor_override,
    stock_count: c.stock_count,
    ...(c.stock_basis ? { stock_basis: c.stock_basis } : {}),
    image_url: pickRowImage(matrix, c),
  }));

  const group: ImVariantGroup = {
    label: buildGroupLabel(matrix),
    template_key: templateKey,
    rows,
  };

  return {
    group,
    axes: matrix.axes,
    source_provenance: matrix.source_provenance,
  };
}

/** Convenience resolver: returns a group that can be rendered.
 *  Priority: explicit `variants` (single-axis legacy) first, else adapt
 *  from `variants_matrix`. Returns `null` when neither is set. */
export function resolveRenderableVariantGroup(product: {
  readonly variants?: ImVariantGroup;
  readonly variants_matrix?: ImVariantMatrix | null;
}): {
  readonly group: ImVariantGroup;
  readonly source: 'variants' | 'variants_matrix';
  readonly matrix?: ImVariantMatrix;
} | null {
  if (product.variants && product.variants.rows.length > 0) {
    return { group: product.variants, source: 'variants' };
  }
  if (product.variants_matrix && product.variants_matrix.combinations.length > 0) {
    const adapted = matrixToGroup(product.variants_matrix);
    return {
      group: adapted.group,
      source: 'variants_matrix',
      matrix: product.variants_matrix,
    };
  }
  return null;
}
