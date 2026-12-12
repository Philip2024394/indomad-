// apps/web/src/components/landing/hero-plane.tsx
//
// Fnew75 — landing-hero cargo-aircraft flyover animation.
//
// Behaviour (owner-sealed 2026-12-12, flight-path revision
// 2026-12-12 PM):
//   • Appears only in the landing-hero backdrop (parent carries
//     overflow-hidden so the animation is clipped to the hero and
//     cannot introduce horizontal page scroll).
//   • Realistic landing-approach flight path: starts small and HIGH on
//     the left (lifted -70px from the baseline anchor), descends on a
//     gentle arc as it grows, exits completely off the LOWER right
//     edge. Simulates a cargo aircraft on final approach.
//   • Easing: cubic-bezier(0.35, 0.05, 0.6, 1) — slow start (far
//     distance), accelerating descent toward the exit.
//   • Cycle: 18 s between flight starts. Visible flight: ~6.5 s.
//     Hidden pause: ~10.1 s. (Owner-adjusted 2026-12-12 PM — "little
//     slower movement"; +20 % duration vs the earlier 15 s cycle.)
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
          /* High-left start, 70 px above the baseline anchor, small
             scale, invisible. */
          0%   { transform: translate3d(0, -70px, 0) scale(0.22); opacity: 0; }
          /* Fade in while still far away. */
          4%   { transform: translate3d(2vw, -65px, 0) scale(0.28); opacity: 1; }
          /* Descending approach — exits off the LOWER right edge. The
             10 rem padding on translateX guarantees the entire scaled
             bounding box is beyond the viewport right edge. */
          40%  { transform: translate3d(calc(100vw + 10rem), 140px, 0) scale(1.5); opacity: 1; }
          42%  { opacity: 0; }
          /* Snap back to high-left start, invisible, for the quiescent
             pause before the next cycle. */
          100% { transform: translate3d(0, -70px, 0) scale(0.22); opacity: 0; }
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
          animation: imade-plane-flyover 18s cubic-bezier(0.35, 0.05, 0.6, 1) infinite;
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
