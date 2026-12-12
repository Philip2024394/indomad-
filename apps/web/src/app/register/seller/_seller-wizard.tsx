'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { createSellerAccount } from '@/lib/im-account/store';
import {
  SELLER_CATEGORY_LABELS,
  type ImSellerCategory,
} from '@/lib/im-account/types';

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;

type SellerForm = {
  display_name: string;
  email: string;
  password: string;
  password_confirm: string;
  country: string;
  phone_e164: string;
  seller_category: ImSellerCategory | '';
  business_legal_name: string;
  business_registration_number: string;
  city: string;
  region: string;
  terms_accepted: boolean;
};

const EMPTY: SellerForm = {
  display_name: '',
  email: '',
  password: '',
  password_confirm: '',
  country: '',
  phone_e164: '',
  seller_category: '',
  business_legal_name: '',
  business_registration_number: '',
  city: '',
  region: '',
  terms_accepted: false,
};

const STEP_LABELS = [
  'Identity',
  'Password',
  'Contact',
  'Category',
  'Business',
  'Terms',
  'Confirm',
];

export function SellerRegistrationWizard() {
  const router = useRouter();
  const { refresh } = useAccount();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<SellerForm>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function update<K extends keyof SellerForm>(key: K, value: SellerForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validateStep(s: Step): string | null {
    if (s === 1) {
      if (!form.display_name.trim()) return 'Display name is required.';
      if (!form.email.trim() || !form.email.includes('@')) return 'Enter a valid email address.';
    }
    if (s === 2) {
      if (form.password.length < 8) return 'Password must be at least 8 characters.';
      if (form.password !== form.password_confirm) return 'Passwords do not match.';
    }
    if (s === 3) {
      if (!form.country.trim()) return 'Country is required.';
      if (!form.phone_e164.trim().startsWith('+')) {
        return 'Phone number must start with + and the country code.';
      }
    }
    if (s === 4) {
      if (!form.seller_category) return 'Choose the category that matches your business.';
    }
    if (s === 6) {
      if (!form.terms_accepted) return 'You must accept the seller terms to continue.';
    }
    return null;
  }

  function next() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => (Math.min(7, s + 1) as Step));
  }

  function back() {
    setError(null);
    setStep((s) => (Math.max(1, s - 1) as Step));
  }

  function submit() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    if (!form.seller_category) return;
    createSellerAccount({
      display_name: form.display_name.trim(),
      seller_category: form.seller_category,
      business_legal_name: form.business_legal_name.trim() || null,
      business_registration_number: form.business_registration_number.trim() || null,
      city: form.city.trim() || null,
      region: form.region.trim() || null,
      country: form.country.trim(),
      ktp_status: 'not_submitted',
      ktp_submitted_at_iso: null,
      business_verification_status: 'not_submitted',
      business_verification_submitted_at_iso: null,
      classification_status: 'not_submitted',
      classification_submitted_at_iso: null,
    });
    refresh();
    setDone(true);
  }

  if (done) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <div className="rounded-xl border border-brand-gold/40 bg-brand-gold/5 p-6">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brand-gold/20 text-brand-gold">
              <Check className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-brand-cream">Seller account created</h1>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-brand-cream/70">
            Your seller identity is saved. Before you can list a product, a
            factory or a property, IndonesiaMade needs to verify who you are
            — this keeps the directory honest and protects buyers.
          </p>
          <div className="mt-4 rounded-lg border border-amber-200/40 bg-amber-200/5 p-4">
            <p className="inline-flex items-center gap-2 text-[0.72rem] font-bold uppercase tracking-wide text-amber-100">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Identity verification next
            </p>
            <p className="mt-1 text-[0.75rem] leading-relaxed text-amber-50/80">
              If you are listing from Indonesia we ask for a KTP (national
              identity card) scan. Documents are only reviewed by
              IndonesiaMade admin and are never shown publicly.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/register/seller/verification"
              className="rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
            >
              Start identity verification
            </Link>
            <button
              type="button"
              onClick={() => router.push('/account')}
              className="rounded-md border border-brand-gold/50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-brand-gold hover:bg-brand-gold/10"
            >
              Verify later
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-brand-gold hover:text-brand-gold-deep"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Back to home
      </Link>

      <header className="mt-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          SELL · Register
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
          Create a seller account
        </h1>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
          Seven short steps. We ask how you want to sell so the directory can
          honestly distinguish an actual manufacturer from a distributor,
          wholesaler or agent — misrepresentation is the one thing we will
          not host.
        </p>
      </header>

      <ol className="mt-5 flex flex-wrap items-center gap-2 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-brand-cream/60">
        {STEP_LABELS.map((label, idx) => {
          const n = (idx + 1) as Step;
          return (
            <li
              key={label}
              className={
                n === step
                  ? 'rounded-full border border-brand-gold/60 bg-brand-gold/10 px-2 py-0.5 text-brand-gold'
                  : n < step
                    ? 'rounded-full border border-brand-gold/30 bg-brand-gold/5 px-2 py-0.5 text-brand-gold/70'
                    : 'rounded-full border border-brand-card-border px-2 py-0.5'
              }
            >
              {label}
            </li>
          );
        })}
      </ol>

      <div className="mt-5 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5">
        {step === 1 ? (
          <div className="space-y-4">
            <Field
              label="Public display name (shop / factory name)"
              value={form.display_name}
              onChange={(v) => update('display_name', v)}
              autoComplete="organization"
            />
            <Field
              label="Email address"
              type="email"
              value={form.email}
              onChange={(v) => update('email', v)}
              autoComplete="email"
            />
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <Field
              label="Password (min 8 characters)"
              type="password"
              value={form.password}
              onChange={(v) => update('password', v)}
              autoComplete="new-password"
            />
            <Field
              label="Confirm password"
              type="password"
              value={form.password_confirm}
              onChange={(v) => update('password_confirm', v)}
              autoComplete="new-password"
            />
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <Field
              label="Country"
              value={form.country}
              onChange={(v) => update('country', v)}
              autoComplete="country-name"
            />
            <Field
              label="Phone (international format)"
              value={form.phone_e164}
              onChange={(v) => update('phone_e164', v)}
              autoComplete="tel"
            />
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-3">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
              What best describes you?
            </p>
            <p className="text-[0.72rem] italic leading-relaxed text-brand-cream/60">
              Choose honestly. &quot;Manufacturer — factory&quot; is reserved
              for sellers who actually own the production line; distributors
              and wholesalers have their own badges so buyers can see who
              they&apos;re dealing with.
            </p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(Object.keys(SELLER_CATEGORY_LABELS) as ImSellerCategory[]).map((cat) => {
                const selected = form.seller_category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => update('seller_category', cat)}
                    className={
                      'rounded-lg border px-3 py-2 text-left text-sm transition ' +
                      (selected
                        ? 'border-brand-gold bg-brand-gold/10 text-brand-gold'
                        : 'border-brand-card-border bg-brand-card-input text-brand-cream hover:border-brand-gold/40')
                    }
                  >
                    {SELLER_CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="space-y-4">
            <Field
              label="Registered business legal name (if any)"
              value={form.business_legal_name}
              onChange={(v) => update('business_legal_name', v)}
            />
            <Field
              label="Business registration / NIB / tax ID (if any)"
              value={form.business_registration_number}
              onChange={(v) => update('business_registration_number', v)}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="City" value={form.city} onChange={(v) => update('city', v)} />
              <Field label="Region / province" value={form.region} onChange={(v) => update('region', v)} />
            </div>
            <p className="text-[0.68rem] italic leading-relaxed text-brand-cream/60">
              These fields are optional at sign-up. Verified status is only
              awarded after a reviewer at IndonesiaMade has inspected the
              documents — never automatically.
            </p>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="space-y-3 text-[0.78rem] leading-relaxed text-brand-cream/80">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
              Seller terms (summary)
            </p>
            <ul className="list-disc space-y-1 pl-5 text-[0.75rem] text-brand-cream/80">
              <li>You declare only what you actually sell, make or represent.</li>
              <li>You will not list stolen, counterfeit or prohibited goods.</li>
              <li>IndonesiaMade may remove listings that mislead buyers.</li>
              <li>Documents submitted for verification stay private to admin.</li>
              <li>Verified status is never purchased, it is reviewed and earned.</li>
            </ul>
            <label className="mt-4 flex items-start gap-2 text-[0.75rem]">
              <input
                type="checkbox"
                checked={form.terms_accepted}
                onChange={(e) => update('terms_accepted', e.target.checked)}
                className="mt-1 h-4 w-4 accent-brand-gold"
              />
              <span>I accept the seller terms above.</span>
            </label>
          </div>
        ) : null}

        {step === 7 ? (
          <div className="space-y-2 text-[0.78rem] leading-relaxed text-brand-cream/80">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
              Confirm details
            </p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.75rem]">
              <dt className="font-bold text-brand-cream/60">Display name</dt>
              <dd>{form.display_name}</dd>
              <dt className="font-bold text-brand-cream/60">Email</dt>
              <dd>{form.email}</dd>
              <dt className="font-bold text-brand-cream/60">Country</dt>
              <dd>{form.country}</dd>
              <dt className="font-bold text-brand-cream/60">Phone</dt>
              <dd>{form.phone_e164}</dd>
              <dt className="font-bold text-brand-cream/60">Category</dt>
              <dd>{form.seller_category ? SELLER_CATEGORY_LABELS[form.seller_category] : '—'}</dd>
              <dt className="font-bold text-brand-cream/60">Business</dt>
              <dd>{form.business_legal_name || <span className="italic text-brand-cream/50">Not declared</span>}</dd>
              <dt className="font-bold text-brand-cream/60">City / region</dt>
              <dd>
                {[form.city, form.region].filter(Boolean).join(', ') || (
                  <span className="italic text-brand-cream/50">Not declared</span>
                )}
              </dd>
            </dl>
          </div>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-md border border-red-400/50 bg-red-500/10 px-3 py-2 text-[0.72rem] text-red-200">
            {error}
          </p>
        ) : null}
      </div>

      <div className="mt-5 flex items-center justify-between">
        {step > 1 ? (
          <button
            type="button"
            onClick={back}
            className="rounded-md border border-brand-card-border px-4 py-2 text-xs font-bold uppercase tracking-wide text-brand-cream/80 hover:bg-brand-card-input"
          >
            Back
          </button>
        ) : (
          <span />
        )}
        {step < 7 ? (
          <button
            type="button"
            onClick={next}
            className="rounded-md bg-brand-gold px-5 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            Continue
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            className="rounded-md bg-brand-gold px-5 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            Create seller account
          </button>
        )}
      </div>

      <p className="mt-6 text-center text-[0.7rem] text-brand-cream/60">
        Buying only?{' '}
        <Link href="/register/buyer" className="font-bold text-brand-gold hover:text-brand-gold-deep">
          Register as a buyer
        </Link>
        .
      </p>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className="mt-1 w-full rounded-md border border-brand-card-border bg-brand-card-input px-3 py-2 text-sm text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-gold focus:outline-none"
      />
    </label>
  );
}
