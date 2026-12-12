// apps/web/src/components/landing/hero-plane.tsx
//
// Fnew75 — landing-hero cargo-aircraft flyover animation.
//
// Behaviour (owner-sealed 2026-12-12):
//   • Appears only in the landing-hero backdrop (parent carries
//     overflow-hidden so the animation is clipped to the hero and
//     cannot introduce horizontal page scroll).
//   • Starts small near the left, grows uniformly as it moves right,
//     exits completely beyond the right edge.
//   • Cycle: 15 s between flight starts. Visible flight: ~6 s. Hidden
//     pause: ~9 s.
//   • Sits behind hero text and header controls (stacking inherited
//     from the z-0 backdrop wrapper; header is z-30, hero text z-10).
//   • pointer-events: none — never intercepts clicks, scrolls, taps.
//   • Honours prefers-reduced-motion by disabling the animation and
//     hiding the asset entirely.
//
// Trademark note: the current asset carries DHL livery per owner
// override 2026-12-12. Three prior sealed Fnew75 revisions excluded
// this asset; CD-10 remains open. Replace with an unbranded cargo
// aircraft before any push to origin.
//
// Pure server component — plain <style> + <div>, no client hooks. The
// style tag uses a unique keyframe name (`imade-plane-flyover`) to
// avoid any global collision.
export function LandingHeroPlane() {
  return (
    <>
      <style>{`
        @keyframes imade-plane-flyover {
          0%   { transform: translate3d(0, 0, 0) scale(0.22); opacity: 0; }
          4%   { opacity: 1; }
          40%  { transform: translate3d(calc(100vw + 10rem), 0, 0) scale(1.5); opacity: 1; }
          42%  { opacity: 0; }
          100% { transform: translate3d(0, 0, 0) scale(0.22); opacity: 0; }
        }
        .imade-hero-plane {
          position: absolute;
          top: 22%;
          left: 4vw;
          width: 160px;
          height: 90px;
          background-image: url('/landing/cargo-jet-approach.png');
          background-size: contain;
          background-repeat: no-repeat;
          background-position: center;
          pointer-events: none;
          will-change: transform, opacity;
          transform-origin: center;
          animation: imade-plane-flyover 15s linear infinite;
          z-index: 1;
        }
        @media (prefers-reduced-motion: reduce) {
          .imade-hero-plane { animation: none; opacity: 0; }
        }
      `}</style>
      <div aria-hidden="true" className="imade-hero-plane" />
    </>
  );
}
