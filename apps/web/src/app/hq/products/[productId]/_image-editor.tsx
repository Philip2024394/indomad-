'use client';

// src/app/hq/products/[productId]/_image-editor.tsx
//
// HQ · Canvas-based image editor (rectangle select + replace with
// background colour, undo/redo, preview, save as new version).
//
// Owner-sealed directive 2026-12-14:
//  - Admin can view the original image.
//  - Rectangle selection tool (mouse + touch). Freehand selection is
//    NOT in this first pass — documented honestly as REMAINING.
//  - Operation: crop OR replace selection with a chosen background
//    colour. Background colour defaults to a sample taken from the
//    image's top-left corner (typically the backdrop) and can be
//    adjusted by the admin before applying.
//  - Preview before saving (the canvas IS the preview — every edit
//    reflects on the visible canvas before the admin hits Save).
//  - Undo / redo history stack.
//  - Saved versions are NEW files next to the original (the server
//    writes <stem>-edited-<ts>.<ext> and never touches the original).
//  - "Do not remove genuine manufacturer branding or model
//    information where doing so could misrepresent the product." —
//    this UX note is surfaced inline so the admin reads it before
//    every selection.
//
// Honesty notes (do NOT skip):
//  - This editor edits pixels. If the admin paints over genuine
//    product stamping/labels/model IDs, the resulting image is a
//    misrepresentation and MUST NOT be published. The UI reminds the
//    admin of this on every session; enforcement is a human discipline
//    issue, not a technical one.
//  - "Background sampling" means: we read the pixel colour at (0, 0)
//    of the source image and use it as the default fill. If the
//    backdrop is a gradient or textured, the replacement WILL show as
//    a flat patch — that is deliberate: the admin should notice and
//    either recomission the shot or accept the limitation.

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

type Rect = { x: number; y: number; w: number; h: number };

export function HqImageEditorDialog({
  productId,
  sourceUrl,
  sourceIndex,
  onClose,
  onSaved,
}: {
  productId: string;
  sourceUrl: string;
  sourceIndex: number;
  onClose: () => void;
  onSaved: (savedUrl: string, replaceIndex: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [bgColor, setBgColor] = useState<string>('#ffffff');

  // Undo/redo: we keep PNG dataURLs on the stack. For short histories
  // + reasonable image sizes this is fine; a production editor would
  // snapshot ImageData instead.
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Selection rectangle (canvas coordinates, pre-DPR scaling)
  const [selection, setSelection] = useState<Rect | null>(null);
  const draggingRef = useRef<{
    startX: number;
    startY: number;
  } | null>(null);

  // Load the source image onto the canvas
  useLayoutEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setError('Canvas 2D context unavailable.');
        return;
      }
      ctx.drawImage(img, 0, 0);
      // Sample top-left as default background colour
      try {
        const d = ctx.getImageData(0, 0, 1, 1).data;
        setBgColor(
          `#${d[0]!.toString(16).padStart(2, '0')}${d[1]!.toString(16).padStart(2, '0')}${d[2]!.toString(16).padStart(2, '0')}`,
        );
      } catch {
        // CORS-tainted canvas; fall back to white
      }
      // Seed history with the untouched image
      const dataUrl = canvas.toDataURL('image/png');
      setHistory([dataUrl]);
      setHistoryIndex(0);
      // Match overlay size
      const overlay = overlayRef.current;
      if (overlay) {
        overlay.width = img.naturalWidth;
        overlay.height = img.naturalHeight;
      }
      setLoading(false);
    };
    img.onerror = () => {
      if (cancelled) return;
      setError('Failed to load the source image.');
      setLoading(false);
    };
    img.src = sourceUrl;
    return () => {
      cancelled = true;
    };
  }, [sourceUrl]);

  // Draw the current selection on the overlay canvas whenever it changes
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    if (!selection) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
    ctx.lineWidth = Math.max(2, overlay.width / 400);
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(selection.x, selection.y, selection.w, selection.h);
    ctx.restore();
  }, [selection]);

  function canvasCoords(
    e: ReactPointerEvent<HTMLCanvasElement>,
  ): { x: number; y: number } {
    const overlay = overlayRef.current;
    if (!overlay) return { x: 0, y: 0 };
    const rect = overlay.getBoundingClientRect();
    const scaleX = overlay.width / rect.width;
    const scaleY = overlay.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function onPointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (loading || error) return;
    const { x, y } = canvasCoords(e);
    draggingRef.current = { startX: x, startY: y };
    setSelection({ x, y, w: 0, h: 0 });
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    const drag = draggingRef.current;
    if (!drag) return;
    const { x, y } = canvasCoords(e);
    const x0 = Math.min(drag.startX, x);
    const y0 = Math.min(drag.startY, y);
    const w = Math.abs(x - drag.startX);
    const h = Math.abs(y - drag.startY);
    setSelection({ x: x0, y: y0, w, h });
  }

  function onPointerUp(e: ReactPointerEvent<HTMLCanvasElement>) {
    draggingRef.current = null;
    try {
      (e.target as HTMLCanvasElement).releasePointerCapture(e.pointerId);
    } catch {
      /* no-op */
    }
  }

  function pushHistory(dataUrl: string) {
    setHistory((prev) => {
      // Truncate anything beyond the current index before appending
      const next = prev.slice(0, historyIndex + 1);
      next.push(dataUrl);
      // Cap at 25 snapshots to bound memory
      while (next.length > 25) next.shift();
      return next;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 24));
  }

  function applyFillSelection() {
    const canvas = canvasRef.current;
    if (!canvas || !selection) return;
    if (selection.w < 2 || selection.h < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.fillRect(selection.x, selection.y, selection.w, selection.h);
    ctx.restore();
    pushHistory(canvas.toDataURL('image/png'));
    setSelection(null);
  }

  function applyCropToSelection() {
    const canvas = canvasRef.current;
    if (!canvas || !selection) return;
    if (selection.w < 10 || selection.h < 10) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cropped = ctx.getImageData(
      Math.round(selection.x),
      Math.round(selection.y),
      Math.round(selection.w),
      Math.round(selection.h),
    );
    canvas.width = cropped.width;
    canvas.height = cropped.height;
    ctx.putImageData(cropped, 0, 0);
    const overlay = overlayRef.current;
    if (overlay) {
      overlay.width = cropped.width;
      overlay.height = cropped.height;
    }
    pushHistory(canvas.toDataURL('image/png'));
    setSelection(null);
  }

  function restoreFromDataUrl(dataUrl: string) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const img = new window.Image();
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      const overlay = overlayRef.current;
      if (overlay) {
        overlay.width = img.naturalWidth;
        overlay.height = img.naturalHeight;
      }
    };
    img.src = dataUrl;
  }

  function undo() {
    if (historyIndex <= 0) return;
    const prevIndex = historyIndex - 1;
    restoreFromDataUrl(history[prevIndex]!);
    setHistoryIndex(prevIndex);
    setSelection(null);
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    const nextIndex = historyIndex + 1;
    restoreFromDataUrl(history[nextIndex]!);
    setHistoryIndex(nextIndex);
    setSelection(null);
  }

  function revertToOriginal() {
    if (history.length === 0) return;
    restoreFromDataUrl(history[0]!);
    setHistoryIndex(0);
    setSelection(null);
  }

  async function save() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSaving(true);
    setError(null);
    try {
      // JPEG at quality 0.92 — product photos compress well and the
      // server accepts up to 8MB.
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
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
      onSaved(json.saved_url, sourceIndex);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-label="Image editor"
    >
      <div
        className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-brand-gold/40 bg-brand-navy text-brand-cream"
        ref={containerRef}
      >
        <header className="flex items-center justify-between border-b border-brand-card-border/60 px-4 py-2">
          <h2 className="text-sm font-semibold text-brand-gold">
            Edit image
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-brand-card-border px-2 py-1 text-[0.72rem] hover:bg-brand-navy/60"
          >
            Close
          </button>
        </header>

        <div className="border-b border-brand-card-border/60 bg-brand-navy/60 px-4 py-2 text-[0.72rem] text-brand-cream/80">
          Draw a rectangle over the area you want to modify. Then{' '}
          <strong>fill</strong> it with the background colour, or{' '}
          <strong>crop</strong> to that rectangle. Do NOT paint over
          genuine product stamping, model codes or manufacturer
          branding that is part of the physical product — that would
          misrepresent the item.
        </div>

        {error && (
          <div className="border-b border-rose-500/60 bg-rose-900/30 px-4 py-2 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="flex flex-1 flex-col gap-3 overflow-hidden p-3 lg:flex-row">
          <div className="relative flex-1 overflow-auto rounded border border-brand-card-border/60 bg-black/30">
            {loading && (
              <div className="p-6 text-center text-sm text-brand-cream/70">
                Loading image…
              </div>
            )}
            <div className="relative inline-block">
              <canvas
                ref={canvasRef}
                className="block max-w-full"
                style={{ touchAction: 'none' }}
              />
              <canvas
                ref={overlayRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className="absolute inset-0 block max-w-full cursor-crosshair"
                style={{ touchAction: 'none' }}
              />
            </div>
          </div>

          <aside className="w-full shrink-0 lg:w-56">
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[0.68rem] uppercase tracking-wide text-brand-cream/70">
                  Background colour
                </label>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-10 w-full rounded border border-brand-card-border bg-transparent"
                />
                <p className="mt-1 text-[0.62rem] text-brand-cream/50">
                  Default sampled from the top-left pixel.
                </p>
              </div>

              <button
                type="button"
                onClick={applyFillSelection}
                disabled={!selection || saving}
                className="w-full rounded bg-brand-gold px-3 py-2 text-[0.75rem] font-medium text-brand-navy hover:bg-brand-gold/90 disabled:opacity-40"
              >
                Fill selection
              </button>
              <button
                type="button"
                onClick={applyCropToSelection}
                disabled={!selection || saving}
                className="w-full rounded border border-brand-gold/60 px-3 py-2 text-[0.75rem] font-medium text-brand-gold hover:bg-brand-gold/10 disabled:opacity-40"
              >
                Crop to selection
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={undo}
                  disabled={historyIndex <= 0}
                  className="flex-1 rounded border border-brand-card-border px-2 py-1 text-[0.72rem] hover:bg-brand-navy/60 disabled:opacity-30"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={historyIndex >= history.length - 1}
                  className="flex-1 rounded border border-brand-card-border px-2 py-1 text-[0.72rem] hover:bg-brand-navy/60 disabled:opacity-30"
                >
                  Redo
                </button>
              </div>
              <button
                type="button"
                onClick={revertToOriginal}
                className="w-full rounded border border-brand-card-border px-2 py-1 text-[0.72rem] hover:bg-brand-navy/60"
              >
                Revert to original
              </button>

              <div className="border-t border-brand-card-border/60 pt-3">
                <button
                  type="button"
                  onClick={save}
                  disabled={saving || loading}
                  className="w-full rounded bg-emerald-600 px-3 py-2 text-[0.8rem] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save as new version'}
                </button>
                <p className="mt-1 text-[0.62rem] text-brand-cream/50">
                  Writes a new file next to the original. The original
                  is kept untouched.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
