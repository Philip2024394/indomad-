import { ImagePlus } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Admin-upload image placeholder.
 *
 * Used anywhere a real photograph is needed but NOT yet published. No stock
 * imagery is fabricated. The slot documents exactly what the admin must
 * upload (subject, framing, orientation, ratio) so the production content
 * admin knows what to source.
 *
 * Deliberately not implemented with Next/Image — nothing is being rendered
 * except the authoring brief. When admin uploads the real asset, this
 * component should be replaced at the call-site with a real <Image />.
 */
export type ImageSlotProps = {
  /** Short title for the content admin. */
  label: string;
  /** Precise description of the required photograph. */
  brief: string;
  /** Aspect ratio class; defaults to aspect-[4/3]. */
  aspect?: string;
  /** Optional slug / asset-key hint for the content admin. */
  assetKey?: string;
  /** Additional className for layout. */
  className?: string;
};

export function ImageSlot({
  label,
  brief,
  aspect = 'aspect-[4/3]',
  assetKey,
  className,
}: ImageSlotProps) {
  return (
    <figure
      role="group"
      aria-label={`Image placeholder: ${label}`}
      className={cn(
        'relative w-full overflow-hidden rounded-xl border border-dashed border-brand-gold/40 bg-brand-card-dark',
        aspect,
        className,
      )}
    >
      <div className="absolute inset-0 flex flex-col items-start justify-between gap-3 p-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-brand-gold/40 bg-brand-gold/10 px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-brand-gold">
          <ImagePlus className="h-3 w-3" aria-hidden="true" />
          Admin upload required
        </span>

        <figcaption className="w-full">
          <p className="text-xs font-bold text-white sm:text-sm">{label}</p>
          <p className="mt-1 text-[0.72rem] leading-relaxed text-neutral-300 sm:text-xs">
            {brief}
          </p>
          {assetKey ? (
            <p className="mt-2 font-mono text-[0.6rem] text-neutral-500">
              asset: <span className="text-brand-gold">{assetKey}</span>
            </p>
          ) : null}
        </figcaption>
      </div>
    </figure>
  );
}
