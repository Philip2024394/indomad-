import Image from 'next/image';

/**
 * Founder introduction (brief §1 "Meet the Founder").
 *
 * Positioning constraints honoured:
 *  - Verified founder portrait published 2026-12-11 (owner-supplied).
 *  - European background + 15+ years manufacturing experience is named
 *    without quoting any specific factory, client or project that is
 *    not yet owner-approved for publication.
 *  - Ongoing factory investment is described as "continued involvement"
 *    — the precise nature (own investment, partner-factory investment,
 *    ongoing development) is left to the owner to specify once agreed.
 *
 * Copy follows the owner-supplied draft verbatim where a direct quote
 * is given and paraphrases only to adapt layout.
 */
export function WhoWeAreFounder() {
  return (
    <section
      id="founder"
      aria-labelledby="founder-heading"
      className="relative mx-auto w-full max-w-container px-5 py-14 sm:px-8"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-brand-gold">
        Meet the Founder
      </p>
      <h2
        id="founder-heading"
        className="mt-2 text-2xl font-bold leading-tight text-white sm:text-4xl"
      >
        European manufacturing background.
        <span className="mt-1 block text-brand-gold">
          More than 15 years of practical experience.
        </span>
      </h2>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_1.3fr] lg:items-start">
        <div className="space-y-4">
          <figure className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-brand-card-border bg-brand-card-dark shadow-lg">
            <Image
              src="/brand/founder-portrait.png"
              alt="Founder of IndonesianMade, photographed on location in Indonesia."
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-center"
            />
          </figure>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-neutral-200 sm:text-base">
          <p>
            IndonesianMade was established around a simple belief: international
            buyers deserve more than a supplier&rsquo;s telephone number. They
            deserve knowledgeable people on the ground who understand
            manufacturing, take responsibility for coordination and recognise
            the importance of every investment made by the customer.
          </p>
          <p>
            Our founder brings a European background and more than 15 years of
            experience in the manufacturing process, with continued involvement
            in factory investment and development today.
          </p>
          <p>
            That experience provides an understanding of what customers expect
            when purchasing products internationally: consistent standards,
            attention to detail, honest communication, realistic production
            schedules and the confidence that their requirements are being
            taken seriously.
          </p>
          <p>
            We understand that every order represents an investment. Whether a
            customer is requesting a single sample, placing a small production
            order or arranging a substantial manufacturing contract, the
            responsibility is the same: to handle the process professionally,
            maintain communication and keep progress moving.
          </p>
        </div>
      </div>
    </section>
  );
}
