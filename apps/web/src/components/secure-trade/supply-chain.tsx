import { User, ShieldCheck, Factory, ClipboardCheck, PackageOpen, Ship, MapPin, ArrowDown } from 'lucide-react';

/**
 * Supply-chain relationship diagram (brief §5).
 *
 * Vertical flow on mobile, large editorial panel on desktop. The highlight
 * is the IndonesianMade node and the responsibility note beneath each party.
 * Nothing is implied about already-contracted suppliers.
 */
type Node = {
  id: string;
  title: string;
  responsibility: string;
  Icon: typeof User;
  highlight?: boolean;
};

const CHAIN: ReadonlyArray<Node> = [
  { id: 'buyer', title: 'Buyer / Importer', responsibility: 'Defines requirements, approves specifications and quotations, pays suppliers and providers.', Icon: User },
  { id: 'im', title: 'IndonesianMade — Local Sourcing Representative', responsibility: 'Coordinates the chain. Represents the agreed interests of the buyer on the ground.', Icon: ShieldCheck, highlight: true },
  { id: 'mfg', title: 'Manufacturer / Factory / Workshop', responsibility: 'Responsible for their products and agreed production obligations.', Icon: Factory },
  { id: 'qc', title: 'Product and Quality-Control Services', responsibility: 'Responsible for the inspections they undertake under their agreed scope.', Icon: ClipboardCheck },
  { id: 'pkg', title: 'Packaging and Export Documentation Providers', responsibility: 'Responsible for their contracted packaging and documentation services.', Icon: PackageOpen },
  { id: 'freight', title: 'Freight Forwarder / Logistics Provider', responsibility: 'Responsible for the contracted transport, carriage and related services.', Icon: Ship },
  { id: 'shipment', title: 'International Shipment', responsibility: 'Governed by the carrier, applicable regulations and the chosen Incoterms.', Icon: MapPin },
  { id: 'dest', title: 'Buyer / Destination Importer', responsibility: 'Responsible for import clearance, destination duties, taxes and onward handling.', Icon: User },
];

export function SupplyChain() {
  return (
    <section
      aria-labelledby="supply-chain-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        The supply-chain relationship
      </p>
      <h2 id="supply-chain-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        We Help You Navigate the Supply Chain.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        IndonesianMade coordinates the chain and provides a central point of
        communication. Each party has a defined responsibility &mdash; we do
        not stand in for their obligations.
      </p>

      <ol className="mt-6 flex flex-col gap-0">
        {CHAIN.map((node, idx) => {
          const Icon = node.Icon;
          const isLast = idx === CHAIN.length - 1;
          return (
            <li key={node.id} className="flex flex-col items-stretch">
              <div
                className={
                  node.highlight
                    ? 'relative overflow-hidden rounded-2xl border-2 border-brand-gold bg-gradient-to-br from-brand-gold/20 via-brand-card-dark to-brand-card-dark p-4 shadow-xl sm:p-5'
                    : 'relative overflow-hidden rounded-2xl border border-brand-card-border bg-brand-card-dark p-4 sm:p-5'
                }
              >
                <div className="flex items-start gap-3">
                  <span
                    className={
                      node.highlight
                        ? 'inline-flex h-11 w-11 flex-none items-center justify-center rounded-lg bg-brand-gold/25 text-brand-gold ring-1 ring-brand-gold'
                        : 'inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40'
                    }
                  >
                    <Icon
                      className={node.highlight ? 'h-5 w-5' : 'h-4 w-4'}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    {node.highlight ? (
                      <p className="text-[0.6rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
                        Local representation
                      </p>
                    ) : null}
                    <h3
                      className={
                        node.highlight
                          ? 'mt-0.5 text-base font-bold text-white sm:text-lg'
                          : 'text-sm font-bold text-white'
                      }
                    >
                      {node.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-300 sm:text-sm">
                      <span className="font-semibold text-neutral-200">Responsibility: </span>
                      {node.responsibility}
                    </p>
                  </div>
                </div>
              </div>

              {!isLast ? (
                <div className="flex justify-center py-2">
                  <ArrowDown className="h-4 w-4 text-brand-gold/70" aria-hidden="true" />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      <p className="mt-5 rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
        Existing relationships with specific manufacturers, inspectors and
        freight providers are described only where supporting evidence is
        available for the given engagement. The diagram illustrates the
        coordination structure, not a pre-contracted network.
      </p>
    </section>
  );
}
