// src/app/hq/products/[productId]/_evidence-panel.tsx
//
// HQ · Round-2 evidence panel (read-only, server component).
// Owner directive 2026-12-14 — surface the promoted variants_matrix +
// evidence_state on the product edit page so HQ reviewers can see what has
// already been captured (brand, shop, seller-declared attributes, 7-step
// chain) without touching the publication gate. Fields live on the raw
// override JSON; the typed `ImProductOverride` ignores them. Panel is
// read-only: HQ progression is still a data-file edit today.

type SevenStepEntry = {
  state: string;
  note: string;
};

type EvidenceState = {
  captured_at?: string;
  source?: {
    system?: string;
    shop_id?: string | null;
    shop_name?: string | null;
    shop_is_official?: boolean;
    item_id?: string | null;
  };
  brand?: { id?: number | string; name?: string; basis?: string } | null;
  seller_declared_origin?: string | null;
  warranty?: { type?: string | null; duration?: string | null; basis?: string };
  seven_step_chain?: {
    step_1_supplier_identity?: SevenStepEntry;
    step_2_manufacture_origin?: SevenStepEntry;
    step_3_price?: SevenStepEntry;
    step_4_variants?: SevenStepEntry;
    step_5_image_rights?: SevenStepEntry;
    step_6_stock?: SevenStepEntry;
    step_7_hq_approval?: SevenStepEntry;
  };
  gate_status?: string;
};

type MatrixAxis = {
  key: string;
  label_source: string;
  label_customer: string;
  values: ReadonlyArray<{ id: string; name_source: string; name_customer: string }>;
};

type MatrixCombo = {
  id: string;
  axis_values: Record<string, string>;
  price_minor_override: number | null;
  stock_count: number | null;
};

type VariantsMatrix = {
  axes: ReadonlyArray<MatrixAxis>;
  combinations: ReadonlyArray<MatrixCombo>;
  source_provenance?: {
    source_system?: string;
    source_product_id?: string | null;
    captured_at?: string | null;
    unresolved_axis_keys?: ReadonlyArray<string>;
    notes?: string | null;
  };
};

const STATE_COLOUR: Record<string, string> = {
  VERIFIED: 'text-emerald-300',
  PROMOTED_TO_MATRIX_UNRESOLVED: 'text-amber-300',
  SELLER_DECLARED: 'text-amber-300',
  MISSING: 'text-neutral-400',
  NOT_RECORDED: 'text-neutral-400',
  BLOCKED: 'text-rose-300',
};

function Row({ label, state, note }: { label: string; state?: string; note?: string }) {
  const colour = state ? STATE_COLOUR[state] ?? 'text-neutral-300' : 'text-neutral-300';
  return (
    <div className="grid grid-cols-[14rem_11rem_1fr] gap-3 py-1 text-[0.78rem]">
      <div className="text-brand-cream/70">{label}</div>
      <div className={`font-mono ${colour}`}>{state ?? '—'}</div>
      <div className="text-brand-cream/60">{note ?? '—'}</div>
    </div>
  );
}

export function HqRd2EvidencePanel({
  override,
}: {
  override: Record<string, unknown> | null;
}) {
  if (!override) return null;
  const evidence = override['evidence_state'] as EvidenceState | undefined;
  const matrix = override['variants_matrix'] as VariantsMatrix | undefined;
  if (!evidence && !matrix) return null;

  const chain = evidence?.seven_step_chain ?? {};

  return (
    <section className="mb-6 rounded-lg border border-brand-gold/20 bg-brand-navy/60 p-4">
      <h2 className="mb-3 text-sm font-semibold text-brand-gold">
        Round-2 evidence chain {evidence?.gate_status ? `· Gate: ${evidence.gate_status}` : ''}
      </h2>

      {evidence && (
        <div className="mb-4 space-y-1 text-[0.78rem] text-brand-cream/80">
          {evidence.brand?.name && (
            <div>
              <span className="text-brand-cream/60">Brand (source-declared): </span>
              <span className="font-semibold">{evidence.brand.name}</span>
              {evidence.brand.id !== undefined && (
                <span className="text-brand-cream/40"> · id {String(evidence.brand.id)}</span>
              )}
            </div>
          )}
          {evidence.source && (
            <div>
              <span className="text-brand-cream/60">Research source: </span>
              <span>{evidence.source.system ?? '—'}</span>
              {evidence.source.shop_name && (
                <span className="text-brand-cream/60">
                  {' · shop '}
                  <span className="font-mono text-brand-cream/80">{evidence.source.shop_name}</span>
                  {evidence.source.shop_is_official && (
                    <span className="ml-1 rounded bg-brand-gold/20 px-1 text-[0.65rem] text-brand-gold">
                      official shop
                    </span>
                  )}
                </span>
              )}
            </div>
          )}
          <div>
            <span className="text-brand-cream/60">Seller-declared origin: </span>
            <span className={evidence.seller_declared_origin ? 'text-amber-300' : 'text-neutral-400'}>
              {evidence.seller_declared_origin ?? 'not provided by seller'}
            </span>
            <span className="ml-2 text-[0.72rem] text-brand-cream/40">
              (seller claim — not independently verified)
            </span>
          </div>
          {evidence.warranty && (
            <div>
              <span className="text-brand-cream/60">Warranty (seller-declared): </span>
              <span>{evidence.warranty.type ?? '—'}</span>
              {evidence.warranty.duration && <span> · {evidence.warranty.duration}</span>}
            </div>
          )}
        </div>
      )}

      <div className="mb-4 rounded border border-brand-cream/10 p-2">
        <div className="mb-2 text-[0.72rem] uppercase tracking-wide text-brand-cream/50">
          7-step publication chain
        </div>
        <Row label="1. Supplier identity"     state={chain.step_1_supplier_identity?.state} note={chain.step_1_supplier_identity?.note} />
        <Row label="2. Manufacture origin"    state={chain.step_2_manufacture_origin?.state} note={chain.step_2_manufacture_origin?.note} />
        <Row label="3. Price (wholesale)"     state={chain.step_3_price?.state} note={chain.step_3_price?.note} />
        <Row label="4. Variants"              state={chain.step_4_variants?.state} note={chain.step_4_variants?.note} />
        <Row label="5. Image rights"          state={chain.step_5_image_rights?.state} note={chain.step_5_image_rights?.note} />
        <Row label="6. Stock"                 state={chain.step_6_stock?.state} note={chain.step_6_stock?.note} />
        <Row label="7. HQ approval"           state={chain.step_7_hq_approval?.state} note={chain.step_7_hq_approval?.note} />
      </div>

      {matrix && (
        <div className="rounded border border-brand-cream/10 p-2">
          <div className="mb-2 text-[0.72rem] uppercase tracking-wide text-brand-cream/50">
            Promoted variants_matrix (source-observed only — never Cartesian)
          </div>
          <div className="text-[0.78rem] text-brand-cream/80">
            <div>
              {matrix.axes.length} axis · {matrix.combinations.length} source-observed combination
              {matrix.combinations.length === 1 ? '' : 's'}
            </div>
            {matrix.axes.map((a) => (
              <div key={a.key} className="ml-2 mt-1 text-brand-cream/70">
                <span className="text-brand-cream/50">Axis:</span>{' '}
                <span className="font-mono">{a.key}</span>{' '}
                <span className="text-brand-cream/50">
                  (label_source &quot;{a.label_source}&quot; → label_customer &quot;{a.label_customer}&quot;)
                </span>
                <div className="ml-4 text-brand-cream/60">
                  values: {a.values.map((v) => v.name_source).join(' · ')}
                </div>
              </div>
            ))}
            {matrix.source_provenance?.unresolved_axis_keys &&
              matrix.source_provenance.unresolved_axis_keys.length > 0 && (
                <div className="mt-2 text-amber-300">
                  Unresolved axis labels (HQ to classify):{' '}
                  {matrix.source_provenance.unresolved_axis_keys.join(', ')}
                </div>
              )}
            <div className="mt-2 text-[0.72rem] text-brand-cream/40">
              All combinations ship with <span className="font-mono">price_minor_override:null</span> and{' '}
              <span className="font-mono">stock_count:null</span> — honesty invariants from matrix-types.
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
