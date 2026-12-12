'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Upload, FileImage, Check } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { setKtpStatus } from '@/lib/im-account/store';
import { KTP_STATUS_LABELS } from '@/lib/im-account/types';

const ACCEPTED = 'image/jpeg,image/png,application/pdf';
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export function SellerVerificationClient() {
  const { account, refresh } = useAccount();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const currentStatus = account?.seller?.ktp_status ?? 'not_submitted';

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const f = e.target.files?.[0];
    if (!f) {
      setFileName(null);
      setFileSize(null);
      return;
    }
    if (!ACCEPTED.split(',').includes(f.type)) {
      setError('Please upload a JPG, PNG or PDF.');
      setFileName(null);
      setFileSize(null);
      return;
    }
    if (f.size > MAX_BYTES) {
      setError('File is larger than 5 MB. Please compress and try again.');
      setFileName(null);
      setFileSize(null);
      return;
    }
    setFileName(f.name);
    setFileSize(f.size);
  }

  async function submit() {
    if (!fileName) {
      setError('Choose a file first.');
      return;
    }
    setSubmitting(true);
    setError(null);
    // Demo-only "submission": we DO NOT actually upload the file bytes.
    // Real implementation requires encrypted private storage + reviewer
    // workflow + audit log — out of scope for the local demo.
    await new Promise((r) => setTimeout(r, 600));
    setKtpStatus('submitted_awaiting_review');
    refresh();
    setSubmitting(false);
  }

  const submittedState =
    currentStatus === 'submitted_awaiting_review' ||
    currentStatus === 'additional_information_required' ||
    currentStatus === 'verified' ||
    currentStatus === 'rejected';

  return (
    <section className="relative z-10 mx-auto w-full max-w-container px-4 pt-24 sm:pt-28">
      <Link
        href="/account"
        className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-brand-gold hover:text-brand-gold-deep"
      >
        <ArrowLeft className="h-3 w-3" aria-hidden="true" /> Back to my account
      </Link>

      <header className="mt-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
          Seller · Identity verification
        </p>
        <h1 className="mt-1 text-xl font-bold text-brand-cream sm:text-2xl">
          Verify your seller identity
        </h1>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-brand-cream/70">
          Upload a clear image of your KTP (Indonesian national ID) or
          equivalent government-issued ID. An IndonesiaMade admin reviews it
          manually; we never show the document to buyers or to other sellers.
        </p>
      </header>

      {!account?.seller ? (
        <div className="mt-6 rounded-xl border border-amber-200/40 bg-amber-200/10 p-4">
          <p className="text-sm text-amber-100">
            No seller account found in this browser. Create a seller account
            first.
          </p>
          <Link
            href="/register/seller"
            className="mt-3 inline-block rounded-md bg-brand-gold px-4 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep"
          >
            Register as a seller
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-5 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5">
            <p className="inline-flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Current status
            </p>
            <p className="mt-1 text-lg font-bold text-brand-cream">
              {KTP_STATUS_LABELS[currentStatus]}
            </p>
            {currentStatus === 'verified' ? (
              <p className="mt-2 text-[0.72rem] leading-relaxed text-emerald-200">
                You are identity-verified. This is independent of listing
                authenticity — each product, factory or property listing is
                reviewed on its own merits.
              </p>
            ) : null}
            {currentStatus === 'rejected' ? (
              <p className="mt-2 text-[0.72rem] leading-relaxed text-red-200">
                The last document submitted was rejected by our reviewer.
                You may re-submit with a clearer scan.
              </p>
            ) : null}
            {currentStatus === 'additional_information_required' ? (
              <p className="mt-2 text-[0.72rem] leading-relaxed text-amber-100">
                Reviewer needs additional information. Please upload an
                updated scan with the full card visible.
              </p>
            ) : null}
          </div>

          <div className="mt-5 rounded-xl border border-brand-card-border bg-brand-card-dark/60 p-5">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-brand-gold/80">
              Document requirements
            </p>
            <ul className="mt-2 space-y-1 text-[0.75rem] text-brand-cream/80">
              <li>• JPG, PNG or PDF — max 5 MB.</li>
              <li>• Full card edges visible, no cropping of the ID number area.</li>
              <li>• Natural light. No obscuring glare or hand-written mark-up.</li>
              <li>• Name on the ID must match the seller account display name.</li>
            </ul>

            <div className="mt-4 rounded-lg border border-dashed border-brand-gold/40 bg-brand-card-input/60 p-5 text-center">
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED}
                className="hidden"
                onChange={onPick}
                disabled={submitting || submittedState}
              />
              <FileImage className="mx-auto h-8 w-8 text-brand-gold/80" aria-hidden="true" />
              <p className="mt-2 text-sm text-brand-cream/80">
                {fileName
                  ? `Selected: ${fileName}${fileSize ? ` (${Math.round(fileSize / 1024)} KB)` : ''}`
                  : 'No file selected'}
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={submitting || submittedState}
                className="mt-3 inline-flex items-center gap-1 rounded-md border border-brand-gold/50 bg-brand-gold/10 px-4 py-2 text-xs font-bold uppercase tracking-wide text-brand-gold hover:bg-brand-gold/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" /> Choose file
              </button>
            </div>

            {error ? (
              <p className="mt-3 rounded-md border border-red-400/50 bg-red-500/10 px-3 py-2 text-[0.72rem] text-red-200">
                {error}
              </p>
            ) : null}

            <p className="mt-3 rounded-md border border-amber-200/30 bg-amber-200/5 px-3 py-2 text-[0.68rem] italic leading-relaxed text-amber-100/80">
              Demo build note: the file is <strong>not</strong> uploaded to
              any server. Only the fact that you submitted is recorded (in
              browser storage). Live product requires encrypted private
              storage with server-only access and a human-reviewer workflow.
            </p>

            <div className="mt-4 flex items-center justify-between">
              <Link
                href="/account"
                className="text-[0.7rem] font-semibold text-brand-cream/70 hover:text-brand-cream"
              >
                Save for later
              </Link>
              <button
                type="button"
                onClick={submit}
                disabled={submitting || submittedState || !fileName}
                className="inline-flex items-center gap-1 rounded-md bg-brand-gold px-5 py-2 text-xs font-bold uppercase tracking-wide text-black hover:bg-brand-gold-deep disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  'Submitting…'
                ) : submittedState ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" /> Submitted
                  </>
                ) : (
                  'Submit for review'
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
