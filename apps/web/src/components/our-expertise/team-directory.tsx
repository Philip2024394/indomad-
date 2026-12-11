import { UserRound, FileWarning, Lock } from 'lucide-react';
import { ImageSlot } from '@/components/shared/image-slot';

/**
 * Named specialist team directory &mdash; pending verified publication.
 *
 * The brief recommends a named team directory, but is clear that each
 * person's expertise, years of experience and qualifications must be
 * verified before publication. We therefore render three structural
 * placeholder cards so the design is complete and the production content
 * admin can see exactly what each profile needs. No names, titles,
 * photographs or qualifications are invented.
 */
type Placeholder = {
  roleHint: string;
  disciplineHint: string;
  photoAssetKey: string;
  photoBrief: string;
};

const PLACEHOLDERS: ReadonlyArray<Placeholder> = [
  {
    roleHint: 'Head of Joinery & Furniture',
    disciplineHint: 'Technical drawings, manufacturing specifications, 25+ years of first-hand experience.',
    photoAssetKey: 'our-expertise/team/joinery-lead.jpg',
    photoBrief: 'Professional head-and-shoulders portrait, neutral background, friendly but composed expression. Portrait orientation.',
  },
  {
    roleHint: 'Head of Textile & Garment Production',
    disciplineHint: 'Fabric selection, cut-make-trim coordination, workwear and specialist garments.',
    photoAssetKey: 'our-expertise/team/textile-lead.jpg',
    photoBrief: 'Professional head-and-shoulders portrait, neutral background. Portrait orientation.',
  },
  {
    roleHint: 'Head of Export Logistics',
    disciplineHint: 'Freight forwarding, container shipping, port and documentation coordination.',
    photoAssetKey: 'our-expertise/team/logistics-lead.jpg',
    photoBrief: 'Professional head-and-shoulders portrait, neutral background. Portrait orientation.',
  },
];

export function TeamDirectory() {
  return (
    <section
      aria-labelledby="team-directory-heading"
      className="relative mx-auto w-full max-w-container px-5 py-12 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Named specialist team
      </p>
      <h2 id="team-directory-heading" className="mt-2 text-xl font-bold text-white sm:text-2xl">
        Our People, Our Qualifications &mdash; Verified Before Publication.
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">
        A named specialist team directory is being prepared. Every entry
        will state the individual&rsquo;s actual expertise, years of
        experience and qualifications. Nothing is published here until each
        profile has been verified.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {PLACEHOLDERS.map((p) => (
          <article
            key={p.roleHint}
            className="rounded-2xl border border-dashed border-brand-gold/40 bg-brand-card-dark p-5"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/40 bg-brand-gold/10 px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-wide text-brand-gold">
              <FileWarning className="h-3 w-3" aria-hidden="true" />
              Pending verification
            </span>

            <div className="mt-4 flex items-start gap-4">
              <div className="w-24 flex-none">
                <ImageSlot
                  label="Portrait"
                  brief={p.photoBrief}
                  aspect="aspect-[3/4]"
                  assetKey={p.photoAssetKey}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-brand-gold">
                  <UserRound className="h-3 w-3" aria-hidden="true" />
                  Role (indicative)
                </p>
                <p className="mt-1 text-sm font-bold text-white">{p.roleHint}</p>
                <p className="mt-3 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-brand-gold">
                  Discipline
                </p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-300">{p.disciplineHint}</p>
                <p className="mt-3 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-brand-gold">
                  Name &amp; qualifications
                </p>
                <p className="mt-1 text-xs italic leading-relaxed text-neutral-400">
                  Published after verification.
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-brand-card-border bg-brand-card-dark p-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold ring-1 ring-brand-gold/40">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-xs leading-relaxed text-neutral-200 sm:text-sm">
            IndonesianMade does not publish specialist profiles until each
            person&rsquo;s role, experience and qualifications have been
            documented and approved for publication. The cards above are
            structural placeholders for the production content admin.
          </p>
        </div>
      </div>
    </section>
  );
}
