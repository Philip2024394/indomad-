import { ChevronDown } from 'lucide-react';

/**
 * World Delivery FAQ (brief §11).
 *
 * Seventeen questions covering sampling, courier/air/sea choices, container
 * sizes, Indonesian ports, duties, documents, customs holds, insurance and
 * tracking. Deliberately conservative: no guaranteed transit times, no
 * guaranteed prices, no partner claims.
 */
type Entry = { q: string; a: string };

const FAQ: ReadonlyArray<Entry> = [
  {
    q: 'Can you arrange delivery of a single product sample?',
    a: 'Yes. Samples and small items can be sent through suitable postal services or international courier networks, subject to the destination country and product restrictions.',
  },
  {
    q: 'Do you use DHL or FedEx?',
    a: 'DHL and FedEx are examples of international couriers that commonly serve Indonesia. The courier used for a specific shipment depends on the destination, service availability, product and route. IndonesianMade is not a partner, agent or representative of DHL, FedEx or any other named courier.',
  },
  {
    q: 'Can you send items by Pos Indonesia?',
    a: 'Pos Indonesia operates national and international postal services that can be suitable for documents and smaller items. Availability depends on the destination country and the postal connections in place at the time of sending.',
  },
  {
    q: 'What is the difference between courier and air freight?',
    a: 'Courier services are typically door-to-door for smaller parcels under a single transport contract. Air freight handles larger or heavier consignments through airport-to-airport or door-to-door arrangements, usually involving a forwarder and separate handling at each end.',
  },
  {
    q: 'How does international sea freight work?',
    a: 'Cargo is collected from the supplier, prepared for export, moved to an Indonesian port, loaded onto a vessel operated by a shipping line, carried to the destination port, cleared through customs and then delivered inland to the buyer.',
  },
  {
    q: 'What is LCL?',
    a: 'LCL means Less than Container Load. The cargo shares a container with shipments from other buyers. LCL can suit smaller commercial consignments where a full container is not required.',
  },
  {
    q: 'What is FCL?',
    a: 'FCL means Full Container Load. The buyer takes a complete container, dedicated to their cargo. FCL can suit larger consignments and consistent production runs.',
  },
  {
    q: 'Can I use a 20ft or 40ft container?',
    a: 'Both are standard options for international sea freight. The right size depends on the cargo volume, weight, product density and the route. Availability of specific container types varies by port and shipping line.',
  },
  {
    q: 'Which Indonesian ports can you ship from?',
    a: 'Indonesia has several international ports, and the suitable port for a given shipment depends on the factory location, cargo type, route and carrier schedule. Not every shipping line serves every port.',
  },
  {
    q: 'Do you handle import duty in the destination country?',
    a: 'Destination duties and taxes are set and collected by the destination country\u2019s authorities, not by IndonesianMade. We can coordinate with a customs broker in the destination country to prepare and file the clearance entries.',
  },
  {
    q: 'Do you handle Indonesian export duties?',
    a: 'Indonesian export declaration (PEB) and any applicable export documentation are handled at origin through the appropriate processes. Export duties, where applicable, are set by the Indonesian authorities.',
  },
  {
    q: 'Do port charges appear in the freight quote?',
    a: 'Not always. Terminal handling, documentation, port security and similar charges may appear as separate line items depending on the provider and the commercial terms of the shipment.',
  },
  {
    q: 'What documents will my shipment need?',
    a: 'Typical commercial exports require a commercial invoice, packing list, transport document (AWB or B/L) and the applicable export and destination documents. The exact list depends on the product, destination and chosen service.',
  },
  {
    q: 'Do I need to meet UK or EU or US import requirements?',
    a: 'Yes. Import requirements are set by the destination country, not by Indonesia or IndonesianMade. A product may need classification by HS code, compliance declarations, labelling and in some cases import licences before it can be cleared.',
  },
  {
    q: 'What happens if customs holds the cargo?',
    a: 'Customs may request additional information, documents or inspection before releasing a shipment. We coordinate with the supplier, the freight provider and the appointed broker to supply what is requested. We do not have authority to override customs decisions.',
  },
  {
    q: 'Can I insure the shipment?',
    a: 'Freight insurance is available through insurers and most freight providers. Cover is optional and should be based on the commercial value of the goods and the risks associated with the route and cargo.',
  },
  {
    q: 'Can I track the shipment?',
    a: 'Couriers and most freight services provide tracking references. Granularity varies by provider and mode of transport. IndonesianMade can share the references issued by the provider used for the specific shipment.',
  },
] as const;

export function WorldDeliveryFAQ() {
  return (
    <section
      id="world-delivery-faq"
      aria-labelledby="world-delivery-faq-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Frequently asked questions
      </p>
      <h2 id="world-delivery-faq-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Direct Answers on Routes, Documents and Delivery.
      </h2>

      <ul className="mt-5 space-y-2">
        {FAQ.map(({ q, a }) => (
          <li key={q}>
            <details className="group rounded-lg border border-brand-card-border bg-brand-card-dark">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-white marker:hidden [&::-webkit-details-marker]:hidden">
                <span>{q}</span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-4 w-4 flex-none text-brand-gold transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="border-t border-brand-card-border px-4 py-3 text-xs leading-relaxed text-neutral-300 sm:text-sm">
                {a}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
