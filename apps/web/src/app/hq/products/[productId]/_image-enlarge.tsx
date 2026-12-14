'use client';

// src/app/hq/products/[productId]/_image-enlarge.tsx
//
// HQ · Click-to-enlarge preview for a listing image.
// Shown when the admin clicks a thumbnail. Offers two choices:
//   - Replace image  → file upload replaces the image at this index.
//   - Edit image     → hands off to the existing HqImageEditorDialog.
// Close returns to the listing editor with no change.
//
// Owner-sealed directive 2026-12-14:
//   "each listing in hq - show the images with the listing hq as
//    thumbnails and when selected by admin will enlarge and can
//    select button replace image or edit image."
//
// Honesty notes:
//  - Replace uploads use the SAME endpoint as the canvas editor
//    (/api/hq-dev/products/:id/images). The original file on disk is
//    never overwritten — a new <stem>-edited-<ts>.<ext> is written
//    next to it and recorded in image_history. "Restore original"
//    on the listing editor continues to work after Replace.
//  - The caller decides what "replace" means at list level: this
//    component only resolves the new URL and calls onReplaced(index,
//    newUrl). The listing editor is responsible for updating state.
//  - 8 MB upload cap matches the API; jpeg + png only.

import { useRef, useState } from 'react';

const ACCEPT = 'image/jpeg,image/png';
const MAX_BYTES = 8 * 1024 * 1024;

export function HqImageEnlargeDialog({
  productId,
  sourceUrl,
  sourceIndex,
  onClose,
  onEdit,
  onReplaced,
}: {
  productId: string;
  sourceUrl: string;
  sourceIndex: number;
  onClose: () => void;
  onEdit: () => void;
  onReplaced: (newUrl: string, replacedIndex: number) => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openFilePicker() {
    setError(null);
    fileRef.current?.click();
  }

  async function onFileChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Reset the input so re-selecting the same file re-fires change.
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type)) {
      setError('Pick a JPEG or PNG. Other formats are not accepted.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`File is ${Math.round(file.size / 1024 / 1024)} MB — 8 MB max.`);
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await readAsDataUrl(file);
      const res = await fetch(
        `/api/hq-dev/products/${productId}/images`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            source_url: sourceUrl,
            edited_image_data_url: dataUrl,
          }),
        },
      );
      const json = (await res.json()) as {
        ok: boolean;
        saved_url?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.saved_url) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }
      onReplaced(json.saved_url, sourceIndex);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-label="Image preview"
    >
      <div className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-brand-gold/40 bg-brand-navy text-brand-cream">
        <header className="flex items-center justify-between border-b border-brand-card-border/60 px-4 py-2">
          <h2 className="text-sm font-semibold text-brand-gold">
            Image #{sourceIndex + 1}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-brand-card-border px-2 py-1 text-[0.72rem] hover:bg-brand-navy/60"
          >
            Close
          </button>
        </header>

        {error && (
          <div className="border-b border-rose-500/60 bg-rose-900/30 px-4 py-2 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="flex flex-1 items-center justify-center overflow-auto bg-black/40 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={sourceUrl}
            alt={`enlarged image ${sourceIndex + 1}`}
            className="max-h-[70vh] max-w-full object-contain"
          />
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-card-border/60 bg-brand-navy/60 px-4 py-3">
          <div className="text-[0.68rem] text-brand-cream/60">
            Replace uploads the chosen file as a new version next to the
            original. The original is kept untouched. Edit opens the
            adjustable-selection canvas editor.
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={openFilePicker}
              disabled={uploading}
              className="rounded bg-brand-gold px-3 py-2 text-[0.75rem] font-medium text-brand-navy hover:bg-brand-gold/90 disabled:opacity-40"
            >
              {uploading ? 'Uploading…' : 'Replace image'}
            </button>
            <button
              type="button"
              onClick={onEdit}
              disabled={uploading}
              className="rounded border border-brand-gold/60 px-3 py-2 text-[0.75rem] font-medium text-brand-gold hover:bg-brand-gold/10 disabled:opacity-40"
            >
              Edit image
            </button>
          </div>
        </footer>

        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={onFileChosen}
        />
      </div>
    </div>
  );
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const result = r.result;
      if (typeof result !== 'string') {
        reject(new Error('FileReader returned non-string.'));
        return;
      }
      resolve(result);
    };
    r.onerror = () => reject(new Error('Failed to read file.'));
    r.readAsDataURL(file);
  });
}
