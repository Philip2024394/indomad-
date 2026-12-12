'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { createBuyerAccount } from '@/lib/im-account/store';

type Step = 1 | 2 | 3 | 4;

type BuyerForm = {
  full_name: string;
  email: string;
  password: string;
  password_confirm: string;
  country: string;
  phone_e164: string;
  marketing_opt_in: boolean;
};

const EMPTY: BuyerForm = {
  full_name: '',
  email: '',
  password: '',
  password_confirm: '',
  country: '',
  phone_e164: '',
  marketing_opt_in: false,
};

export function BuyerRegistrationWizard() {
  const router = useRouter();
  const { refresh } = useAccount();
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<BuyerForm>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function update<K extends keyof BuyerForm>(key: K, value: BuyerForm[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validateStep(s: Step): string | null {
    if (s === 1) {
      if (!form.full_name.trim()) return 'Full name is required.';
      if (!form.email.trim() || !form.email.includes('@')) return 'Enter a valid email address.';
    }
    if (s === 2) {
      if (form.password.length < 8) return 'Password must be at least 8 characters.';
      if (form.password !== form.password_confirm) return 'Passwords do not match.';
    }
    if (s === 3) {
      if (!form.country.trim()) return 'Country is required.';
      if (!form.phone_e164.trim().startsWith('+')) {
        return 'Phone number must start with + and the country code (E.164 format, e.g. +44…).';
      }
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
    setStep((s) => (Math.min(4, s + 1) as Step));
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
    createBuyerAccount({
      full_name: form.full_name.trim(),
      email: form.email.trim().toLowerCase(),
      country: form.country.trim(),
      phone_e164: form.phone_e164.trim(),
      marketing_opt_in: form.marketing_opt_in,
    });
    refresh();
    setDone(true);
  }

  if (done) {
    return (
      <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
        <div className="rounded-xl border border-brand-gold/40 bg-brand-gold/5 p-6 text-center">
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-gold/20 text-brand-gold">
            <Check className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-brand-cream">Buyer account created</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-brand-cream/70">
            Your buyer identity is saved in this browser. Address, business
            details and category preferences are collected later at
            point-of-need, not now.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/account"
              className="rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
            >
              Go to my account
            </Link>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="rounded-md border border-brand-gold/50 px-4 py-2 text-xs font-bold uppercase tracking-wide text-brand-gold hover:bg-brand-gold/10"
            >
              Back to home
            </button>
          </div>
          <p className="mt-4 text-[0.68rem] italic leading-relaxed text-brand-cream/50">
            This demo stores your account in local browser storage only. No
            server-side account exists yet.
          </p>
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
          BUY · Register
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
          Create a buyer account
        </h1>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
          Just the essentials to get you discovering products, factories and
          property. Address, business detail and preferences come later — only
          when you save a listing, send an enquiry or check out.
        </p>
      </header>

      <ol className="mt-5 flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-cream/60">
        {[1, 2, 3, 4].map((n) => (
          <li
            key={n}
            className={
              n === step
                ? 'rounded-full border border-brand-gold/60 bg-brand-gold/10 px-2 py-0.5 text-brand-gold'
                : n < step
                  ? 'rounded-full border border-brand-gold/30 bg-brand-gold/5 px-2 py-0.5 text-brand-gold/70'
                  : 'rounded-full border border-brand-card-border px-2 py-0.5'
            }
          >
            {n === 1 ? 'Identity' : n === 2 ? 'Password' : n === 3 ? 'Contact' : 'Confirm'}
          </li>
        ))}
      </ol>

      <div className="mt-5 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5">
        {step === 1 ? (
          <div className="space-y-4">
            <Field label="Full name" value={form.full_name} onChange={(v) => update('full_name', v)} autoComplete="name" />
            <Field label="Email address" type="email" value={form.email} onChange={(v) => update('email', v)} autoComplete="email" />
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
            <p className="text-[0.68rem] italic leading-relaxed text-brand-cream/60">
              The password is held in demo browser storage only. A real account
              with server-side credential handling is not yet wired.
            </p>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <Field label="Country of residence" value={form.country} onChange={(v) => update('country', v)} autoComplete="country-name" />
            <Field
              label="Phone (international format, e.g. +44 7…)"
              value={form.phone_e164}
              onChange={(v) => update('phone_e164', v)}
              autoComplete="tel"
            />
            <label className="mt-2 flex items-start gap-2 text-[0.72rem] leading-relaxed text-brand-cream/80">
              <input
                type="checkbox"
                checked={form.marketing_opt_in}
                onChange={(e) => update('marketing_opt_in', e.target.checked)}
                className="mt-1 h-4 w-4 accent-brand-gold"
              />
              <span>
                Occasional updates about new verified suppliers, factories or
                property. You can withdraw at any time from your account.
              </span>
            </label>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-2 text-[0.78rem] leading-relaxed text-brand-cream/80">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
              Confirm details
            </p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.75rem]">
              <dt className="font-bold text-brand-cream/60">Name</dt>
              <dd>{form.full_name}</dd>
              <dt className="font-bold text-brand-cream/60">Email</dt>
              <dd>{form.email}</dd>
              <dt className="font-bold text-brand-cream/60">Country</dt>
              <dd>{form.country}</dd>
              <dt className="font-bold text-brand-cream/60">Phone</dt>
              <dd>{form.phone_e164}</dd>
              <dt className="font-bold text-brand-cream/60">Marketing</dt>
              <dd>{form.marketing_opt_in ? 'Opted in' : 'No, thank you'}</dd>
            </dl>
            <p className="pt-3 text-[0.68rem] italic leading-relaxed text-brand-cream/60">
              By creating this demo account you agree that nothing on this
              prototype is a binding contract. Terms and privacy notice will
              be presented and consented to in the live product.
            </p>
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
        {step < 4 ? (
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
            Create buyer account
          </button>
        )}
      </div>

      <p className="mt-6 text-center text-[0.7rem] text-brand-cream/60">
        Want to sell on IndonesiaMade?{' '}
        <Link href="/register/seller" className="font-bold text-brand-gold hover:text-brand-gold-deep">
          Register as a seller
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
