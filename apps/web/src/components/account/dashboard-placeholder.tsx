import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface DashboardPlaceholderProps {
  eyebrow: string;
  title: string;
  description: string;
  Icon?: LucideIcon;
  /** Primary action — must be a real route, not a fake. */
  action?: { href: string; label: string };
  /** Secondary explanatory body. Optional. */
  children?: ReactNode;
  /**
   * When true, render an "Database not connected yet" footnote.
   * Compose with Exception-L honesty: pages that would otherwise
   * read from Supabase must say so plainly instead of showing "0".
   */
  awaitingDb?: boolean;
}

export function DashboardPlaceholder({
  eyebrow,
  title,
  description,
  Icon,
  action,
  children,
  awaitingDb,
}: DashboardPlaceholderProps) {
  return (
    <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 pb-16 sm:pt-28">
      <header className="flex items-start gap-4">
        {Icon ? (
          <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-brand-gold/10 text-brand-gold ring-1 ring-brand-gold/30">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        ) : null}
        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
            {eyebrow}
          </p>
          <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">{title}</h1>
          <p className="mt-2 text-[0.8rem] leading-relaxed text-brand-cream/70">{description}</p>
        </div>
      </header>

      {children ? (
        <div className="mt-6 rounded-xl border border-brand-card-border bg-brand-card-dark/50 p-5 text-[0.78rem] leading-relaxed text-brand-cream/80">
          {children}
        </div>
      ) : null}

      {action ? (
        <div className="mt-6">
          <Link
            href={action.href}
            className="inline-block rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            {action.label}
          </Link>
        </div>
      ) : null}

      {awaitingDb ? (
        <p className="mt-6 inline-flex items-center gap-2 rounded-md border border-amber-200/40 bg-amber-200/5 px-3 py-2 text-[0.68rem] text-amber-100/90">
          <span aria-hidden="true">●</span>
          The marketplace database isn&apos;t connected to this build yet. Your
          data on this page will appear once the Supabase project is
          provisioned and migrations are applied.
        </p>
      ) : null}
    </section>
  );
}
