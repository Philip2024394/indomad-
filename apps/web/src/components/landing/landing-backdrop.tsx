import Image from 'next/image';

/**
 * `<LandingBackdrop>` — top-of-page hero photograph + gradient overlays,
 * extracted from the landing page so sister pages (register/buyer,
 * register/seller — which also serve as the demo-mode sign-in and
 * create-account entries) can share the exact same visual surface.
 *
 * - 90vh absolute layer, anchored to the top of the containing `<main>`.
 * - `/brand/hero-bg.png` as `fill` + `object-cover object-top`.
 * - Dark gradient-br overlay keeps marketing + form copy legible.
 * - Bottom fade blends into the page's black background.
 *
 * The landing-hero cargo-aircraft flyover (`<LandingHeroPlane>`) is NOT
 * part of this shared backdrop — it is composed separately on the
 * landing page only. Parent `<main>` must be `relative isolate bg-black`
 * for the backdrop to anchor and clip correctly.
 */
export function LandingBackdrop() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] overflow-hidden bg-white"
      >
        <Image
          src="/brand/hero-bg.png"
          alt=""
          role="presentation"
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
        {/* Soft gradient wash — gentle darken at top for header legibility,
            fades to transparent so the photo reads naturally. 2026-12-13 M
            white-flip. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-transparent"
        />
      </div>
      {/* Bottom fade — hero image blends into the page's white background. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[90vh] bg-gradient-to-b from-transparent via-transparent via-70% to-white"
      />
    </>
  );
}
