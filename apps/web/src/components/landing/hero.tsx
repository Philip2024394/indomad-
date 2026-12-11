import Image from 'next/image';
import { getLocale } from '@/i18n/get-locale';
import { createTranslator } from '@/i18n/translate';

/**
 * Hero block.
 *
 * The background photograph lives on the page shell so it spans header-to-footer.
 * This section carries the left-aligned marketing stack and ends with the
 * angled paint-brush badge ("INDONESIA · 17,000+ Islands / A world of making")
 * in the position formerly occupied by the gold CTA button. The CTA has been
 * removed per Founder direction.
 *
 * Server component — reads the active locale directly rather than
 * consuming Context so no "use client" boundary is forced on the page.
 */
export async function LandingHero() {
  const locale = await getLocale();
  const t = createTranslator(locale);
  return (
    <section aria-labelledby="hero-heading" className="relative isolate w-full">
      {/* Dark shade overlay — darkens the hero area of the backdrop photograph
          so the gold + white marketing stack reads clearly. Stronger at the
          top/left where the text sits, fading toward the bottom. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-black/70 via-black/40 to-black/10"
      />

      <div className="relative z-10 px-5 pt-20 pb-6 sm:px-8 sm:pt-24 sm:pb-8">
        <div className="max-w-[18rem] sm:max-w-sm">
          <h1
            id="hero-heading"
            className="font-bold uppercase leading-none tracking-tight text-brand-gold drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]"
          >
            <span className="block text-5xl sm:text-6xl">{t('hero.indonesia')}</span>
          </h1>

          <p className="mt-3 border-b border-brand-gold pb-2 text-[0.7rem] font-semibold uppercase tracking-wider text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)] sm:text-xs">
            {t('hero.gateway')}
          </p>

          <p className="mt-3 text-sm font-semibold text-brand-gold drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
            <span aria-hidden="true">#</span> {t('hero.discover')}
          </p>

          <p className="mt-3 text-[0.72rem] leading-snug text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] sm:text-xs">
            {t('hero.lead')}
          </p>
        </div>

        {/* Paint-brush badge — sits under the hero text, tilted more
            steeply, with enlarged text. "A world of making" is the focal
            tagline so it is sized up and set in a bolder italic. */}
        <div className="mt-6 w-72 sm:mt-8 sm:w-96">
          <div className="relative" style={{ transform: 'rotate(12deg)' }}>
            <Image
              src="/brand/hero-badge.png"
              alt=""
              role="presentation"
              width={380}
              height={220}
              className="h-auto w-full drop-shadow-xl"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center leading-tight">
              <span className="whitespace-nowrap font-bold text-brand-navy text-[0.95rem] sm:text-[1.15rem]">
                {t('hero.badgeLine1')}
              </span>
              <span className="mt-0.5 text-xl font-bold uppercase tracking-wide text-brand-navy sm:text-3xl">
                {t('hero.badgeLine2')}
              </span>
              <span className="mt-1 whitespace-nowrap italic font-extrabold text-brand-navy text-[1.05rem] sm:text-xl">
                {t('hero.badgeLine3')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
