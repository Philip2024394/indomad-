import { Award, CheckCircle2 } from 'lucide-react';
import { ImageSlot } from '@/components/shared/image-slot';

/**
 * European Quality Standard (brief §2).
 *
 * The brief marks this as "the most important part of our service". It is
 * also the section most likely to be read as a regulatory claim, so the
 * body deliberately says "European buyer expectations and internationally
 * recognised quality-control practices" rather than claiming a formal
 * European certification (which §5 later clarifies).
 */
const REQUIREMENTS = [
  'Manufacturing quality and workmanship.',
  'Product finish and presentation.',
  'Materials and specifications.',
  'Packaging strength and protection.',
  'Labelling and product identification.',
  'Carton condition and export preparation.',
  'Consistency across the order.',
] as const;

export function QualityStandard() {
  return (
    <section
      aria-labelledby="quality-standard-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Section 2 &middot; IndonesianMade European Quality Standard
      </p>
      <h2 id="quality-standard-heading" className="mt-2 text-2xl font-bold text-white sm:text-3xl">
        This Is the Most Important Part of Our Service.
      </h2>

      {/* Supporting imagery row — three admin-upload slots. */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ImageSlot
          label="Workmanship close-up"
          brief="Close-up of a finished product being examined — stitching, joinery, weld, finish or surface — in sharp focus. Hands in frame optional. Landscape 4:3."
          assetKey="container-supervision/workmanship-close-up.jpg"
        />
        <ImageSlot
          label="Carton and packaging check"
          brief="Rows of sealed export cartons with shipping marks visible, inspector reviewing them. Landscape 4:3."
          assetKey="container-supervision/packaging-check.jpg"
        />
        <ImageSlot
          label="Loading in progress"
          brief="Container being loaded at the factory loading bay, supervisor present with documents. Landscape 4:3."
          assetKey="container-supervision/loading-in-progress.jpg"
        />
      </div>

      <div className="mt-8 overflow-hidden rounded-3xl border border-brand-gold/40 bg-gradient-to-br from-brand-gold/15 via-brand-gold/5 to-transparent p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand-gold/20 text-brand-gold ring-1 ring-brand-gold/50">
            <Award className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold">
              Our quality commitment
            </p>
            <p className="mt-2 text-sm leading-relaxed text-white sm:text-base">
              IndonesianMade conducts inspections using European buyer
              expectations and internationally recognised quality-control
              practices.
            </p>

            <p className="mt-5 text-xs font-bold uppercase tracking-wide text-brand-gold">
              Products must meet the agreed European-market requirements for:
            </p>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {REQUIREMENTS.map((r) => (
                <li
                  key={r}
                  className="flex items-start gap-2 rounded-lg border border-brand-gold/20 bg-brand-navy/40 px-3 py-2"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand-gold" aria-hidden="true" />
                  <span className="text-xs leading-relaxed text-white sm:text-sm">{r}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4 sm:p-5">
              <p className="text-sm font-bold leading-snug text-white sm:text-base">
                We do not lower inspection standards to accommodate local
                customs, personal relationships, religious sensitivities or
                supplier preferences.
              </p>
              <p className="mt-3 text-xs leading-relaxed text-neutral-200 sm:text-sm">
                Every product is assessed against the agreed specification.
                Nothing less is acceptable.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
