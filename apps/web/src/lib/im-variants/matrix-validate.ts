// src/lib/im-variants/matrix-validate.ts
//
// Pure validator for ImVariantMatrix. Returns an exhaustive list of
// invariant violations; never throws, never mutates. Used by:
//
//   - The dry-run promotion script, which refuses to apply a matrix
//     unless `validateVariantMatrix` returns zero errors.
//   - The HQ PATCH endpoint, which must reject malformed payloads from
//     the admin UI.
//   - Regression tests, which compare recovered matrices against the
//     original provenance.
//
// Owner constraint (Phase 2B, 2026-12-14):
//   - Do not generate combinations absent from source evidence.
//   - Preserve original source variant IDs, axis labels, values.
//   - Prices and stock null unless independently verified.
//
// The validator enforces structural integrity only. It does NOT make
// policy decisions (e.g. "is this price verified?") — those belong on
// the lifecycle gate (`im-public-visibility.ts`).

import type {
  ImVariantAxisDescriptor,
  ImVariantAxisValue,
  ImVariantMatrix,
} from './matrix-types';
import { IM_VARIANT_AXES } from './axes';

export interface ImVariantMatrixError {
  readonly code:
    | 'EMPTY_AXES'
    | 'EMPTY_AXIS_VALUES'
    | 'DUPLICATE_AXIS_KEY'
    | 'DUPLICATE_AXIS_VALUE_ID'
    | 'INVALID_AXIS_ENUM'
    | 'EMPTY_COMBINATIONS'
    | 'DUPLICATE_COMBINATION_ID'
    | 'COMBINATION_AXIS_MISSING'
    | 'COMBINATION_AXIS_UNKNOWN'
    | 'COMBINATION_VALUE_UNKNOWN'
    | 'COMBINATIONS_EXCEED_CARTESIAN'
    | 'INVENTED_PRICE'
    | 'INVENTED_STOCK'
    | 'MISSING_PROVENANCE';
  readonly message: string;
  readonly axis_key?: string;
  readonly combination_id?: string;
}

const VALID_AXIS_KEYS = new Set<string>(IM_VARIANT_AXES.map((a) => a.value));

export function validateVariantMatrix(
  matrix: ImVariantMatrix,
  opts?: { readonly allow_verified_price?: boolean; readonly allow_verified_stock?: boolean },
): ReadonlyArray<ImVariantMatrixError> {
  const errors: ImVariantMatrixError[] = [];

  // ── Provenance presence
  if (!matrix.source_provenance) {
    errors.push({
      code: 'MISSING_PROVENANCE',
      message: 'ImVariantMatrix.source_provenance is required',
    });
  }

  // ── Axes
  if (!Array.isArray(matrix.axes) || matrix.axes.length === 0) {
    errors.push({
      code: 'EMPTY_AXES',
      message: 'ImVariantMatrix.axes must contain at least one axis',
    });
    return errors;
  }

  const seenAxisKeys = new Set<string>();
  const axisByKey = new Map<string, ImVariantAxisDescriptor>();
  const axisValueIdsByKey = new Map<string, Set<string>>();

  for (const axis of matrix.axes) {
    if (!VALID_AXIS_KEYS.has(axis.key)) {
      errors.push({
        code: 'INVALID_AXIS_ENUM',
        message: `Unknown axis enum: '${axis.key}'`,
        axis_key: axis.key,
      });
    }
    if (seenAxisKeys.has(axis.key)) {
      errors.push({
        code: 'DUPLICATE_AXIS_KEY',
        message: `Duplicate axis key: '${axis.key}'`,
        axis_key: axis.key,
      });
    }
    seenAxisKeys.add(axis.key);
    axisByKey.set(axis.key, axis);

    if (!Array.isArray(axis.values) || axis.values.length === 0) {
      errors.push({
        code: 'EMPTY_AXIS_VALUES',
        message: `Axis '${axis.key}' has no values`,
        axis_key: axis.key,
      });
      continue;
    }

    const valueIds = new Set<string>();
    for (const v of axis.values) {
      if (valueIds.has(v.id)) {
        errors.push({
          code: 'DUPLICATE_AXIS_VALUE_ID',
          message: `Axis '${axis.key}' has duplicate value id '${v.id}'`,
          axis_key: axis.key,
        });
      }
      valueIds.add(v.id);
    }
    axisValueIdsByKey.set(axis.key, valueIds);
  }

  // ── Combinations
  if (!Array.isArray(matrix.combinations) || matrix.combinations.length === 0) {
    errors.push({
      code: 'EMPTY_COMBINATIONS',
      message: 'ImVariantMatrix.combinations must contain at least one combination',
    });
    return errors;
  }

  // Cartesian ceiling — number of combinations must not exceed the
  // product of axis cardinalities. (Fewer is fine; source evidence
  // typically covers only a subset.)
  const cartesianCeiling = matrix.axes.reduce(
    (acc, a) => acc * Math.max(1, a.values?.length ?? 0),
    1,
  );
  if (matrix.combinations.length > cartesianCeiling) {
    errors.push({
      code: 'COMBINATIONS_EXCEED_CARTESIAN',
      message: `Combinations count (${matrix.combinations.length}) exceeds Cartesian ceiling (${cartesianCeiling})`,
    });
  }

  const seenComboIds = new Set<string>();
  for (const combo of matrix.combinations) {
    if (seenComboIds.has(combo.id)) {
      errors.push({
        code: 'DUPLICATE_COMBINATION_ID',
        message: `Duplicate combination id '${combo.id}'`,
        combination_id: combo.id,
      });
    }
    seenComboIds.add(combo.id);

    // Every axis must be addressed exactly once.
    for (const axis of matrix.axes) {
      const selected = combo.axis_values?.[axis.key];
      if (selected === undefined) {
        errors.push({
          code: 'COMBINATION_AXIS_MISSING',
          message: `Combination '${combo.id}' is missing axis '${axis.key}'`,
          axis_key: axis.key,
          combination_id: combo.id,
        });
        continue;
      }
      const ids = axisValueIdsByKey.get(axis.key);
      if (!ids || !ids.has(selected)) {
        errors.push({
          code: 'COMBINATION_VALUE_UNKNOWN',
          message: `Combination '${combo.id}' uses axis-value '${selected}' which is not a declared value of axis '${axis.key}'`,
          axis_key: axis.key,
          combination_id: combo.id,
        });
      }
    }

    // Combinations must not reference axes that are not declared.
    for (const key of Object.keys(combo.axis_values || {})) {
      if (!axisByKey.has(key)) {
        errors.push({
          code: 'COMBINATION_AXIS_UNKNOWN',
          message: `Combination '${combo.id}' references axis '${key}' which is not in the matrix`,
          axis_key: key,
          combination_id: combo.id,
        });
      }
    }

    // Honesty invariants.
    const allowPrice = opts?.allow_verified_price === true;
    const allowStock = opts?.allow_verified_stock === true;
    if (!allowPrice && combo.price_minor_override !== null) {
      errors.push({
        code: 'INVENTED_PRICE',
        message: `Combination '${combo.id}' has a non-null price_minor_override but allow_verified_price is false`,
        combination_id: combo.id,
      });
    }
    if (!allowStock && combo.stock_count !== null) {
      errors.push({
        code: 'INVENTED_STOCK',
        message: `Combination '${combo.id}' has a non-null stock_count but allow_verified_stock is false`,
        combination_id: combo.id,
      });
    }
  }

  return errors;
}

/** Helper: structural type-guard. Returns true when the input shape is
 *  a plausible `ImVariantMatrix`. Callers that need stricter validation
 *  should use `validateVariantMatrix` instead. */
export function isVariantMatrix(x: unknown): x is ImVariantMatrix {
  if (typeof x !== 'object' || x === null) return false;
  const m = x as Record<string, unknown>;
  return (
    Array.isArray(m.axes) &&
    Array.isArray(m.combinations) &&
    typeof m.source_provenance === 'object'
  );
}

/** Convenience: pluck the axis descriptor for a given canonical key. */
export function findAxis(
  matrix: ImVariantMatrix,
  key: string,
): ImVariantAxisDescriptor | null {
  return matrix.axes.find((a) => a.key === key) ?? null;
}

/** Convenience: pluck the axis value descriptor for a given key + id. */
export function findAxisValue(
  matrix: ImVariantMatrix,
  key: string,
  valueId: string,
): ImVariantAxisValue | null {
  const axis = findAxis(matrix, key);
  if (!axis) return null;
  return axis.values.find((v) => v.id === valueId) ?? null;
}
