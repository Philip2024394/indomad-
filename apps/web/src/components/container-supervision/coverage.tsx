import { MapPinned, Plane, Ship } from 'lucide-react';

/**
 * Coverage clarification: 17,000 islands, every project size.
 *
 * The published tariff anchors to Bali-area assignments (travel +
 * accommodation included within the £1,000). Supervisions outside the
 * agreed Bali assignment area are available anywhere in Indonesia, with
 * additional travel/accommodation confirmed in advance.
 */
const FACTS = [
  {
    Icon: MapPinned,
    label: 'Every island, every province',
    body: 'Supervisions can be arranged across the Indonesian archipelago — Java, Sumatra, Bali, Kalimantan, Sulawesi, Nusa Tenggara, Maluku, Papua and smaller island provinces where commercial manufacturing is located.',
  },
  {
    Icon: Plane,
    label: 'Every project size',
    body: 'From a single-container consignment to multi-container production runs. Smaller orders are not treated as low-priority — the inspection standard is the same regardless of volume.',
  },
  {
    Icon: Ship,
    label: 'Loading point of the actual shipment',
    body: 'Attendance is at the agreed Indonesian loading location — supplier factory, warehouse, port staging area or forwarder yard — wherever the cargo is physically consolidated into the container.',
  },
] as const;

export function Coverage() {
  return (
    <section
      aria-labelledby="coverage-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Coverage
      </p>
      <h2 id="coverage-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Supervision Across 17,000 Islands &mdash; Regardless of Project Size.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        IndonesianMade&rsquo;s container supervision is an Indonesia-wide
        service. The published tariff is anchored to Bali-area assignments
        because Bali is a primary export corridor for our buyers &mdash; but
        the supervision standard, the inspection method and the written
        report are identical no matter where in Indonesia the container is
        loaded. Projects outside the agreed Bali assignment area are
        confirmed in advance with the applicable travel and accommodation.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {FACTS.map(({ Icon, label, body }) => (
          <div
            key={label}
            className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-5"
          >
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-white sm:text-base">{label}</h3>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-neutral-300 sm:text-sm">
              {body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
