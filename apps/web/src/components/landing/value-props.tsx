/**
 * Simple value-props strip between the search card and footer nav.
 * Mobile-first vertical list. No images; typographic only to stay fast.
 */
const PROPS = [
  {
    title: 'Human-researched sourcing',
    body: 'Every supplier is manually checked. No scraped listings. No fabricated matches.',
  },
  {
    title: 'Pay only if you proceed',
    body: 'Free preview covers the search. A success fee applies only if you move forward.',
  },
  {
    title: 'Indonesian makers, direct',
    body: 'Manufacturers, workshops and verified traders — mapped to your actual spec.',
  },
] as const;

export function ValueProps() {
  return (
    <section
      aria-labelledby="value-heading"
      className="mx-auto mt-8 w-full max-w-container px-4 pb-24"
    >
      <h2 id="value-heading" className="sr-only">
        Why IndoniseaMade
      </h2>
      <ul className="space-y-4">
        {PROPS.map((p) => (
          <li key={p.title} className="rounded-xl bg-white/5 p-4 ring-1 ring-white/5">
            <h3 className="text-sm font-semibold text-brand-gold">{p.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-brand-cream/80">{p.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
