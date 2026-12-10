import Image from 'next/image';

/**
 * Hero block. Full-bleed Balinese temple sunrise photograph with a gloss-yellow
 * paint-brush badge in the top-right carrying the islands claim.
 *
 * Mobile-first. Height uses dvh so the hero area reads as a single viewport
 * on phones without colliding with sticky header / footer nav.
 */
export function LandingHero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate w-full overflow-hidden"
      style={{ height: '58dvh', minHeight: '360px' }}
    >
      {/* Background photograph */}
      <Image
        src="/brand/hero-bg.png"
        alt=""
        role="presentation"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* Gradient scrim for text contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-b from-transparent via-brand-navy/30 to-brand-navy"
      />

      {/* Top-right paint-brush badge with island claim */}
      <div className="absolute right-3 top-3 z-10 w-36 sm:right-4 sm:top-4 sm:w-44">
        <div className="relative">
          <Image
            src="/brand/hero-badge.png"
            alt=""
            role="presentation"
            width={240}
            height={140}
            className="h-auto w-full drop-shadow-lg"
          />
          <div
            className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center"
            aria-hidden="false"
          >
            <span className="font-semibold leading-tight text-brand-navy text-[0.72rem] sm:text-xs">
              17,000+
            </span>
            <span className="text-[0.55rem] font-semibold uppercase tracking-wide text-brand-navy sm:text-[0.6rem]">
              Islands
            </span>
            <span className="mt-0.5 text-[0.5rem] font-medium uppercase tracking-wide text-brand-navy sm:text-[0.55rem]">
              A world of making
            </span>
          </div>
        </div>
      </div>

      {/* Headline */}
      <div className="absolute inset-x-0 bottom-6 z-10 px-4 text-center">
        <h1
          id="hero-heading"
          className="text-balance text-2xl font-semibold leading-tight text-brand-cream drop-shadow-md sm:text-3xl"
        >
          Discover. Source. <span className="text-brand-gold">Buy from Indonesia.</span>
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-sm text-brand-cream/90 sm:text-base">
          A buyer-first gateway to verified Indonesian makers, suppliers and manufacturers.
        </p>
      </div>
    </section>
  );
}
