import { FileText } from 'lucide-react';

/**
 * Documentation checklist (brief §8).
 *
 * Grouped into origin-side, transport/freight and destination-side documents
 * so the buyer can see which party is responsible for each. Content is
 * descriptive, not prescriptive: we do not claim every shipment needs every
 * document, nor that IndonesianMade issues the official ones (PEB, AWB, B/L,
 * certificates of origin, import permits are issued by the appropriate
 * authority or carrier).
 */
type Group = {
  key: string;
  label: string;
  items: ReadonlyArray<{ name: string; detail: string }>;
};

const GROUPS: ReadonlyArray<Group> = [
  {
    key: 'origin',
    label: 'At origin',
    items: [
      { name: 'Commercial invoice', detail: 'Issued by the supplier to describe and value the consignment.' },
      { name: 'Packing list', detail: 'Issued by the supplier to detail cartons, weights and dimensions.' },
      { name: 'PEB (Pemberitahuan Ekspor Barang)', detail: 'Indonesian export declaration filed with customs when applicable.' },
      { name: 'Certificate of origin', detail: 'Issued by the relevant Indonesian authority where applicable to the product or trade agreement.' },
      { name: 'Export permits for restricted goods', detail: 'Required for specific product categories subject to Indonesian export controls.' },
    ],
  },
  {
    key: 'transport',
    label: 'During transport',
    items: [
      { name: 'Air waybill (AWB)', detail: 'Issued by the airline or air-freight carrier as the transport contract and tracking reference.' },
      { name: 'Bill of lading (B/L)', detail: 'Issued by the shipping line as the ocean transport contract and title document.' },
      { name: 'Freight insurance certificate', detail: 'Issued by the insurer when cargo insurance has been selected.' },
    ],
  },
  {
    key: 'destination',
    label: 'At destination',
    items: [
      { name: 'Destination import permits', detail: 'Required by the destination country for specific commodities or regulated categories.' },
      { name: 'Customs entry and clearance documentation', detail: 'Prepared and filed by the destination customs broker on the importer\u2019s behalf.' },
      { name: 'Delivery and final-mile paperwork', detail: 'Provided by the destination delivery agent on receipt of the goods.' },
    ],
  },
] as const;

export function DocumentsChecklist() {
  return (
    <section
      aria-labelledby="documents-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Documentation
      </p>
      <h2 id="documents-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        The Paperwork Behind an International Shipment.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Correct documentation is the single most common reason that
        international shipments move cleanly &mdash; and the single most
        common reason they do not. The documents below are typical for
        commercial exports from Indonesia. Not every shipment needs every
        document, and each is issued by the party responsible for it.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {GROUPS.map((g) => (
          <div
            key={g.key}
            className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-5"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-white sm:text-base">{g.label}</h3>
            </div>
            <ul className="mt-4 space-y-3">
              {g.items.map((it) => (
                <li
                  key={it.name}
                  className="rounded-lg border border-brand-card-border bg-brand-card-input/50 p-3"
                >
                  <p className="text-xs font-bold text-white sm:text-sm">{it.name}</p>
                  <p className="mt-1 text-[0.72rem] leading-relaxed text-neutral-300 sm:text-xs">
                    {it.detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-5 rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
        IndonesianMade does not issue customs or carrier documents. Our
        coordination role is to confirm with the buyer, supplier and
        appointed providers which documents the specific shipment requires,
        and to ensure they are prepared and exchanged in time.
      </p>
    </section>
  );
}
