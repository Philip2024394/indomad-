import { ImageSlot } from '@/components/shared/image-slot';
import { UserCircle2 } from 'lucide-react';

/**
 * Our Team in Indonesia (brief §2).
 *
 * The brief is explicit: show actual team members as they join. Until
 * each profile is verified for publication, every tile is a pending-
 * verification placeholder with a precise admin-upload brief and a
 * named responsibility area. No fictitious names, no stock photos.
 */
type Role = {
  area: string;
  responsibility: string;
};

const ROLES: ReadonlyArray<Role> = [
  {
    area: 'Supplier Communication',
    responsibility:
      'First point of contact with Indonesian suppliers. Clarifies requirements, chases responses and keeps the conversation on-track in the local language.',
  },
  {
    area: 'Sourcing Coordination',
    responsibility:
      'Identifies candidate manufacturers against the buyer\u2019s requirements. Prepares supplier shortlists with honest trade-offs rather than a single \u201Crecommended\u201D name.',
  },
  {
    area: 'Quality Coordination',
    responsibility:
      'Agrees product specifications before production starts. Coordinates sample reviews and documented checks against the agreed standard.',
  },
  {
    area: 'Production Monitoring',
    responsibility:
      'Tracks agreed production milestones, flags delays early and keeps the buyer informed of progress between sample and shipment.',
  },
  {
    area: 'Export & Logistics',
    responsibility:
      'Coordinates export preparation, documentation and freight arrangements with the buyer\u2019s nominated carrier or ours.',
  },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function WhoWeAreTeam() {
  return (
    <section
      aria-labelledby="team-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Our Team in Indonesia
      </p>
      <h2
        id="team-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-4xl"
      >
        Local representatives,
        <span className="mt-1 block text-brand-gold">
          named for the work they do.
        </span>
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300 sm:text-base">
        We introduce team members publicly only after each person&rsquo;s role
        is agreed and their professional photograph is on file. The areas of
        responsibility below reflect how work is coordinated on the ground
        today; named profiles will appear as they are published.
      </p>

      <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {ROLES.map((r) => (
          <li
            key={r.area}
            className="rounded-2xl border border-brand-card-border bg-brand-card-dark p-5 shadow-sm"
          >
            <ImageSlot
              label={`Team: ${r.area} portrait`}
              brief={`Professional portrait of the person responsible for ${r.area}. Taken on-location in Indonesia. 4:5 portrait. Working attire, natural light. Replace this slot with a real photograph only once the person's role and permission to publish are confirmed.`}
              assetKey={`who-we-are/team-${slugify(r.area)}`}
              aspect="aspect-[4/5]"
            />
            <div className="mt-4 flex items-start gap-2">
              <UserCircle2
                className="mt-0.5 h-4 w-4 flex-none text-brand-gold"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-white">{r.area}</p>
                <p className="mt-1 text-[0.78rem] leading-relaxed text-neutral-300">
                  {r.responsibility}
                </p>
              </div>
            </div>
            <p className="mt-3 inline-flex items-center rounded-full border border-brand-gold/40 bg-brand-gold/10 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-brand-gold">
              Pending verification
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
