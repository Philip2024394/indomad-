# Brand assets

The five supplied brand assets are stored here as the canonical reference and
mirrored into `apps/web/public/brand/` for runtime use.

| File                         | Role                                                     | Used by                               |
| ---------------------------- | -------------------------------------------------------- | ------------------------------------- |
| `landing-design-reference.png` | Composite landing design — reference only                | None at runtime                       |
| `logo-gold.png`              | INDONISEA Gold Maritime Logo — sticky header             | `components/landing/header.tsx`       |
| `hero-bg.png`                | Balinese Temple Terrace at Sunrise — hero background     | `components/landing/hero.tsx`         |
| `hero-badge.png`             | Glossy Yellow Paint-Brush Banner — "17,000+ islands"     | `components/landing/hero.tsx`         |
| `footer-nav-icons.png`       | Glossy Gold Navigation Icon Bar — 4-item nav reference   | Design reference only; icons re-drawn as lucide-react equivalents for individual focus/routing per `footer-nav.tsx` |

> The footer nav uses lucide-react glyphs (Search / Users / ShieldCheck /
> Globe) so each tap target is independently focusable, routable and
> accessibility-labelled. The gold-bar PNG is kept here as the visual
> reference the four icons must match.
