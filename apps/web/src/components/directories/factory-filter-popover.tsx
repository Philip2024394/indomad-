'use client';

// src/components/directories/factory-filter-popover.tsx
//
// ─────────────────────────────────────────────────────────────────
// Owner direction 2026-12-15 — FACTORY DIRECTORY FILTER CONTROL.
//
// Yellow "Filter" button sits to the right of the single search
// input on /factories. Clicking opens a modal with three stacked
// fieldsets:
//   1. Factory categories      (multi-select checkboxes)
//   2. Product types           (multi-select checkboxes)
//   3. Sort                    (featured / name / price lo→hi / hi→lo)
//
// The popover submits a plain GET form — same server-side filter
// pipeline as the search bar. It carries the current `q` through as
// a hidden field so applying filters never drops the user's search
// term. Reset is a bare link back to `action` so every URL param
// disappears in a single click.
//
// IDENTITY-PROTECTION NOTE (owner-sealed 2026-12-15):
// The filter UI must not expose factory name or location filters.
// Real factory names live only in HQ; the public directory shows
// alias names + factory number IDs. Product-line connections are
// permitted. Keeping category + product-type filters means the
// customer can discover capability without discovering identity.
// The full alias-rendering layer is a separate task.
// ─────────────────────────────────────────────────────────────────

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Filter, X } from 'lucide-react';

export interface FactoryFilterOption {
  readonly value: string;
  readonly label: string;
}

export interface FactoryFilterPopoverProps {
  /** Target form `action` — the directory URL (`/factories`). */
  readonly action: string;
  /** Current search term, carried through hidden so applying filters
   *  never clears the search. */
  readonly q: string;
  /** Lower-cased category values currently in the URL. */
  readonly currentCategories: ReadonlyArray<string>;
  /** Lower-cased product_type values currently in the URL. */
  readonly currentProductTypes: ReadonlyArray<string>;
  /** Current `sort` value from the URL. */
  readonly currentSort: string;
  readonly factoryCategoryOptions: ReadonlyArray<FactoryFilterOption>;
  readonly productTypeOptions: ReadonlyArray<FactoryFilterOption>;
  readonly sortOptions: ReadonlyArray<FactoryFilterOption>;
}

export function FactoryFilterPopover({
  action,
  q,
  currentCategories,
  currentProductTypes,
  currentSort,
  factoryCategoryOptions,
  productTypeOptions,
  sortOptions,
}: FactoryFilterPopoverProps) {
  const [open, setOpen] = useState(false);
  // `mounted` gate avoids calling `document` during SSR — the portal
  // only renders after the client-side mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Close on Escape + disable body scroll while the modal is open.
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeCount =
    currentCategories.length +
    currentProductTypes.length +
    (currentSort && currentSort !== 'featured' ? 1 : 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          activeCount > 0
            ? `Open filter options (${activeCount} active)`
            : 'Open filter options'
        }
        title="Filter"
        className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-gold text-brand-navy shadow-md transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-brand-navy active:translate-y-px"
      >
        <Filter aria-hidden="true" className="h-4 w-4" />
        {activeCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border-2 border-brand-navy bg-brand-gold px-1 text-[0.6rem] font-bold text-brand-navy"
          >
            {activeCount}
          </span>
        ) : null}
      </button>

      {open && mounted
        ? createPortal(
            renderDialog({
              action,
              q,
              currentCategories,
              currentProductTypes,
              currentSort,
              factoryCategoryOptions,
              productTypeOptions,
              sortOptions,
              onClose: () => setOpen(false),
            }),
            document.body,
          )
        : null}
    </>
  );
}

/** The dialog body is lifted into a helper so the portal callsite stays
 *  readable. `fixed inset-0` + an intentionally high `z-[100]` keeps the
 *  modal above every page-level stacking context (hero backdrop,
 *  masonry cards, header). The portal mounts on `document.body`, so no
 *  ancestor `transform`/`isolation`/`opacity` can trap it. */
function renderDialog(props: {
  action: string;
  q: string;
  currentCategories: ReadonlyArray<string>;
  currentProductTypes: ReadonlyArray<string>;
  currentSort: string;
  factoryCategoryOptions: ReadonlyArray<FactoryFilterOption>;
  productTypeOptions: ReadonlyArray<FactoryFilterOption>;
  sortOptions: ReadonlyArray<FactoryFilterOption>;
  onClose: () => void;
}) {
  const {
    action,
    q,
    currentCategories,
    currentProductTypes,
    currentSort,
    factoryCategoryOptions,
    productTypeOptions,
    sortOptions,
    onClose,
  } = props;
  return (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter factories"
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10 backdrop-blur-sm sm:items-center sm:pt-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <form
            action={action}
            method="get"
            className="w-full max-w-2xl rounded-xl border border-white/10 bg-brand-navy p-5 text-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-brand-gold">
                  Filter factories
                </h2>
                <p className="mt-1 text-[0.7rem] leading-relaxed text-white/60">
                  Filter By Product
                </p>
              </div>
              <button
                type="button"
                aria-label="Close filter"
                onClick={onClose}
                className="shrink-0 rounded-md p-1.5 text-white/70 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-gold"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            {/* Carry the current search term through so applying filters
                does not wipe the user's query. */}
            <input type="hidden" name="q" value={q} />

            <fieldset className="mt-4">
              <legend className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold/80">
                Factory categories
              </legend>
              {factoryCategoryOptions.length === 0 ? (
                <p className="mt-2 text-xs text-white/50">
                  No factory categories available yet.
                </p>
              ) : (
                <div className="mt-2 grid max-h-40 grid-cols-1 gap-y-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {factoryCategoryOptions.map((opt) => (
                    <label
                      key={opt.value}
                      className="inline-flex items-start gap-2 text-sm text-white/85"
                    >
                      <input
                        type="checkbox"
                        name="category"
                        value={opt.value}
                        defaultChecked={currentCategories.includes(opt.value)}
                        className="mt-0.5 h-4 w-4 rounded border-white/30 bg-brand-navy text-brand-gold focus:ring-brand-gold"
                      />
                      <span className="leading-snug">{opt.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>

            <fieldset className="mt-4">
              <legend className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold/80">
                Product types
              </legend>
              {productTypeOptions.length === 0 ? (
                <p className="mt-2 text-xs text-white/50">
                  No product types available yet.
                </p>
              ) : (
                <div className="mt-2 grid max-h-40 grid-cols-1 gap-y-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {productTypeOptions.map((opt) => (
                    <label
                      key={opt.value}
                      className="inline-flex items-start gap-2 text-sm text-white/85"
                    >
                      <input
                        type="checkbox"
                        name="product_type"
                        value={opt.value}
                        defaultChecked={currentProductTypes.includes(
                          opt.value,
                        )}
                        className="mt-0.5 h-4 w-4 rounded border-white/30 bg-brand-navy text-brand-gold focus:ring-brand-gold"
                      />
                      <span className="leading-snug">{opt.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>

            <fieldset className="mt-4">
              <legend className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-gold/80">
                Sort
              </legend>
              <div className="mt-2 flex flex-col gap-1.5">
                {sortOptions.map((opt) => (
                  <label
                    key={opt.value}
                    className="inline-flex items-center gap-2 text-sm text-white/85"
                  >
                    <input
                      type="radio"
                      name="sort"
                      value={opt.value}
                      defaultChecked={currentSort === opt.value}
                      className="h-4 w-4 border-white/30 bg-brand-navy text-brand-gold focus:ring-brand-gold"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 flex items-center justify-end gap-2">
              <a
                href={action}
                className="inline-flex h-10 items-center rounded-lg border border-white/15 px-4 text-sm font-semibold text-white/85 hover:bg-white/5"
              >
                Reset
              </a>
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-lg bg-brand-gold px-5 text-sm font-bold uppercase tracking-wide text-brand-navy shadow-md transition hover:bg-brand-gold-deep focus:outline-none focus:ring-2 focus:ring-brand-gold focus:ring-offset-2 focus:ring-offset-brand-navy active:translate-y-px"
              >
                Apply
              </button>
            </div>
          </form>
        </div>
  );
}
