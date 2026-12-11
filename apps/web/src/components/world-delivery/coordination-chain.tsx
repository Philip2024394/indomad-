import {
  User,
  Factory,
  Handshake,
  Truck,
  ClipboardCheck,
  Plane,
  Anchor,
  Ship,
  ShieldCheck,
  PackageCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Coordination chain (brief §7).
 *
 * Vertical flow from Buyer to Final Delivery with IndonesianMade shown as the
 * coordination layer, never as the carrier, customs authority or licensed
 * freight forwarder. Each node names the party actually responsible for that
 * stage so the diagram does not overclaim.
 */
type Node = {
  key: string;
  label: string;
  responsibility: string;
  Icon: typeof User;
  highlight?: boolean;
};

const CHAIN: ReadonlyArray<Node> = [
  { key: 'buyer', label: 'Buyer', responsibility: 'Confirms the order, destination and preferences.', Icon: User },
  { key: 'manufacturer', label: 'Manufacturer', responsibility: 'Produces the goods and prepares them for release.', Icon: Factory },
  { key: 'indomade', label: 'IndonesianMade', responsibility: 'Coordinates documentation, booking and communication across every other party in this chain.', Icon: Handshake, highlight: true },
  { key: 'collection', label: 'Collection', responsibility: 'Inland transport from the factory to the origin terminal.', Icon: Truck },
  { key: 'export', label: 'Export preparation', responsibility: 'Export declaration, documentation and compliance checks at origin.', Icon: ClipboardCheck },
  { key: 'forwarder', label: 'Freight provider', responsibility: 'The contracted courier, airline or shipping line booked for the route.', Icon: Plane },
  { key: 'origin-port', label: 'Origin port or airport', responsibility: 'Terminal handling, loading and departure from Indonesia.', Icon: Anchor },
  { key: 'transport', label: 'International transport', responsibility: 'Carriage by air or sea to the destination country.', Icon: Ship },
  { key: 'customs', label: 'Destination customs', responsibility: 'Import clearance, duties and regulatory checks by the destination authorities.', Icon: ShieldCheck },
  { key: 'delivery', label: 'Final delivery', responsibility: 'Last-mile delivery to the buyer or nominated warehouse.', Icon: PackageCheck },
] as const;

export function CoordinationChain() {
  return (
    <section
      aria-labelledby="coordination-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        How the chain fits together
      </p>
      <h2 id="coordination-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        A Shipment Involves Many Parties. We Coordinate Between Them.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        Every international shipment from Indonesia moves through several
        independent parties. IndonesianMade is the coordination layer sitting
        between the buyer, the supplier and the providers that actually
        operate transport and clearance. We are not the carrier, the shipping
        line, the customs authority or a licensed customs broker.
      </p>

      <ol className="mt-6 relative border-l border-brand-card-border pl-6 sm:pl-8">
        {CHAIN.map((node) => {
          const Icon = node.Icon;
          return (
            <li key={node.key} className="relative mb-4 last:mb-0">
              <span
                aria-hidden="true"
                className={cn(
                  'absolute -left-[2.35rem] inline-flex h-10 w-10 items-center justify-center rounded-full border ring-4 sm:-left-[2.85rem]',
                  node.highlight
                    ? 'border-brand-gold/50 bg-brand-gold/15 text-brand-gold ring-brand-navy'
                    : 'border-brand-card-border bg-brand-card-dark text-neutral-300 ring-brand-navy',
                )}
              >
                <Icon className="h-4 w-4" />
              </span>

              <div
                className={cn(
                  'rounded-xl border p-4 sm:p-5',
                  node.highlight
                    ? 'border-brand-gold/40 bg-gradient-to-br from-brand-gold/15 via-brand-gold/5 to-transparent shadow-lg'
                    : 'border-brand-card-border bg-brand-card-dark',
                )}
              >
                <p
                  className={cn(
                    'text-sm font-bold sm:text-base',
                    node.highlight ? 'text-brand-gold' : 'text-white',
                  )}
                >
                  {node.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-300 sm:text-sm">
                  {node.responsibility}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-5 rounded-md border border-brand-card-border bg-brand-card-dark px-4 py-3 text-[0.72rem] italic leading-relaxed text-neutral-300 sm:text-xs">
        Each party is responsible for what it is contracted to do.
        IndonesianMade is accountable for the coordination activity it has
        agreed with the buyer. No step above is guaranteed by IndonesianMade
        beyond the services written into the engagement.
      </p>
    </section>
  );
}
