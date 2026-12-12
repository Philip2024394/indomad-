import Link from 'next/link';

/**
 * Single marquee item — a round product avatar and the product name.
 * The shape is intentionally minimal (id / name / image_url) so any
 * future directory feed can be adapted to it without pulling the full
 * ImMockProduct record into the client bundle.
 */
export interface ProductMarqueeItem {
  readonly id: string;
  readonly name: string;
  readonly image_url: string;
}

/**
 * Horizontal, continuously-scrolling carousel of round product avatars.
 *
 * Wiring for the live directory: when a product is published into the
 * /find-products search directory, the page that renders this component
 * should pass the newly-published records in through `items`. The order
 * is caller-controlled (newest-first is a sensible default). When the
 * list is empty the component renders nothing — no "coming soon"
 * placeholder is fabricated.
 *
 * Motion is a CSS keyframe (`im-marquee-left` in globals.css) that
 * translates the track by -50%. The track contains TWO identical
 * copies of the item list placed side by side, so the second copy
 * rolls into the first copy's position exactly as the first rolls
 * off-screen — giving a seamless infinite loop. Hover / focus pauses
 * the motion; `prefers-reduced-motion: reduce` disables it globally.
 *
 * Each tile links to the existing /find-products/[productId] route.
 * No supplier contact, pricing or research-register data is exposed
 * here — this is a landing-page decorative + navigational strip.
 */
export function ProductMarquee({ items }: { items: ReadonlyArray<ProductMarqueeItem> }) {
  if (items.length === 0) return null;

  // The duplicated list is marked aria-hidden so screen readers only
  // announce each product once.
  return (
    <div
      className="im-marquee-viewport relative mt-3 w-full overflow-hidden"
      aria-label="Recently added products"
    >
      {/* Soft fade on the left + right edges so items visually ease in
          and out instead of being chopped at the viewport boundary. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-brand-card-dark to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-brand-card-dark to-transparent"
      />

      <ul className="im-marquee-track flex w-max items-start gap-5 py-2">
        {items.map((item) => (
          <MarqueeTile key={`a-${item.id}`} item={item} />
        ))}
        {items.map((item) => (
          <MarqueeTile key={`b-${item.id}`} item={item} ariaHidden />
        ))}
      </ul>
    </div>
  );
}

function MarqueeTile({
  item,
  ariaHidden = false,
}: {
  item: ProductMarqueeItem;
  ariaHidden?: boolean;
}) {
  return (
    <li className="flex-none" aria-hidden={ariaHidden || undefined}>
      <Link
        href={`/find-products/${item.id}`}
        tabIndex={ariaHidden ? -1 : 0}
        className="group block w-20 text-center focus:outline-none"
        aria-label={ariaHidden ? undefined : item.name}
      >
        <div className="mx-auto h-16 w-16 overflow-hidden rounded-full border border-brand-card-border bg-brand-navy ring-1 ring-black/40 transition group-hover:ring-brand-gold group-focus-visible:ring-brand-gold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image_url}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        </div>
        <p className="mt-1.5 line-clamp-1 text-[0.6rem] font-medium text-neutral-300 group-hover:text-brand-gold">
          {item.name}
        </p>
      </Link>
    </li>
  );
}
