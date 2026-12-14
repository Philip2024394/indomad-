'use client';

// src/app/hq/products/[productId]/_image-editor.tsx
//
// HQ · Canvas-based image editor with an oriented (movable, resizable,
// rotatable) selection container.
//
// Owner-sealed directives:
//   2026-12-14 (first pass): rect selection + fill/crop + undo + save
//                            as new version. Original is never
//                            overwritten.
//   2026-12-14 (second pass): the container must be movable + resizable
//                            with 8 handles AND rotatable by angle.
//                            A "Delete section" action cuts the pixels
//                            inside the container (fills with the
//                            sampled background colour).
//
// Honesty notes (kept verbatim from the first pass + extended):
//  - This editor edits pixels. If the admin paints over genuine product
//    stamping/labels/model IDs or over a real manufacturer mark, the
//    resulting image is a MISREPRESENTATION and MUST NOT be published.
//    The UI shows this warning on every open. Enforcement is a human
//    discipline issue, not a technical one.
//  - "Background sampling" reads the top-left pixel of the source image.
//    If the backdrop is a gradient or textured, the delete section will
//    show as a flat patch. That is deliberate — the admin should notice
//    and either recommission the shot, pick a different colour, or
//    accept the limitation.
//  - Crop is disabled while the selection is rotated (angle != 0). A
//    rotated crop would require rasterising an oblique rectangle, which
//    is out of scope for this editor; delete-section is the rotated
//    operation.

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

type OrientedRect = {
  cx: number;
  cy: number;
  w: number;
  h: number;
  angle: number; // radians
};

type HandleKey = 'tl' | 't' | 'tr' | 'r' | 'br' | 'b' | 'bl' | 'l';

type DragState =
  | { kind: 'draw'; startX: number; startY: number }
  | { kind: 'move'; grabCx: number; grabCy: number; grabX: number; grabY: number }
  | {
      kind: 'resize';
      corner: HandleKey;
      initial: OrientedRect;
    }
  | {
      kind: 'rotate';
      initialAngle: number;
      initialPointerAngle: number;
    };

const HANDLE_HIT_RADIUS = 14; // px in canvas space
const ROTATE_OFFSET = 36;     // distance of rotate handle above the top edge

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

  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const [selection, setSelection] = useState<OrientedRect | null>(null);
  const dragRef = useRef<DragState | null>(null);

  // ─── Load source image onto the canvas ────────────────────────────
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
      try {
        const d = ctx.getImageData(0, 0, 1, 1).data;
        setBgColor(
          `#${d[0]!.toString(16).padStart(2, '0')}${d[1]!.toString(16).padStart(2, '0')}${d[2]!.toString(16).padStart(2, '0')}`,
        );
      } catch {
        /* CORS-tainted canvas; keep white */
      }
      const dataUrl = canvas.toDataURL('image/png');
      setHistory([dataUrl]);
      setHistoryIndex(0);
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

  // ─── Redraw the overlay whenever the selection or its angle changes ─
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    if (!selection) return;
    drawSelection(ctx, selection);
  }, [selection]);

  // ─── Geometry helpers ─────────────────────────────────────────────
  function toLocal(point: { x: number; y: number }, rect: OrientedRect) {
    const c = Math.cos(-rect.angle);
    const s = Math.sin(-rect.angle);
    const dx = point.x - rect.cx;
    const dy = point.y - rect.cy;
    return { x: c * dx - s * dy, y: s * dx + c * dy };
  }

  function handleLocalPositions(rect: OrientedRect) {
    const hw = rect.w / 2;
    const hh = rect.h / 2;
    return {
      tl: { x: -hw, y: -hh },
      t: { x: 0, y: -hh },
      tr: { x: hw, y: -hh },
      r: { x: hw, y: 0 },
      br: { x: hw, y: hh },
      b: { x: 0, y: hh },
      bl: { x: -hw, y: hh },
      l: { x: -hw, y: 0 },
      rot: { x: 0, y: -hh - ROTATE_OFFSET },
    } as const;
  }

  function hitTest(
    point: { x: number; y: number },
    rect: OrientedRect,
  ):
    | { kind: 'rotate' }
    | { kind: 'resize'; corner: HandleKey }
    | { kind: 'body' }
    | null {
    const local = toLocal(point, rect);
    const positions = handleLocalPositions(rect);
    // Rotate handle first — it sits outside the rect and we want it to
    // win over an edge handle when they are close together.
    if (Math.hypot(local.x - positions.rot.x, local.y - positions.rot.y) <
        HANDLE_HIT_RADIUS) {
      return { kind: 'rotate' };
    }
    const corners: HandleKey[] = ['tl', 't', 'tr', 'r', 'br', 'b', 'bl', 'l'];
    for (const key of corners) {
      const h = positions[key];
      if (Math.hypot(local.x - h.x, local.y - h.y) < HANDLE_HIT_RADIUS) {
        return { kind: 'resize', corner: key };
      }
    }
    const hw = rect.w / 2;
    const hh = rect.h / 2;
    if (Math.abs(local.x) <= hw && Math.abs(local.y) <= hh) {
      return { kind: 'body' };
    }
    return null;
  }

  function drawSelection(ctx: CanvasRenderingContext2D, rect: OrientedRect) {
    const canvas = overlayRef.current!;
    const scale = Math.max(2, canvas.width / 400);
    ctx.save();
    ctx.translate(rect.cx, rect.cy);
    ctx.rotate(rect.angle);
    // Dashed outline
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.95)';
    ctx.lineWidth = scale;
    ctx.setLineDash([scale * 4, scale * 3]);
    ctx.strokeRect(-rect.w / 2, -rect.h / 2, rect.w, rect.h);
    ctx.setLineDash([]);
    // Resize handles
    ctx.fillStyle = 'rgba(255, 215, 0, 0.95)';
    ctx.strokeStyle = 'rgba(30, 30, 30, 0.9)';
    ctx.lineWidth = Math.max(1, scale * 0.3);
    const positions = handleLocalPositions(rect);
    const handleR = HANDLE_HIT_RADIUS * 0.6;
    for (const key of ['tl', 't', 'tr', 'r', 'br', 'b', 'bl', 'l'] as const) {
      const h = positions[key];
      ctx.beginPath();
      ctx.arc(h.x, h.y, handleR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Rotate handle: stem + circle
    ctx.beginPath();
    ctx.moveTo(0, -rect.h / 2);
    ctx.lineTo(0, -rect.h / 2 - ROTATE_OFFSET);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -rect.h / 2 - ROTATE_OFFSET, handleR * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function canvasCoords(e: ReactPointerEvent<HTMLCanvasElement>): {
    x: number;
    y: number;
  } {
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

  // ─── Pointer interaction ──────────────────────────────────────────
  function onPointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (loading || error) return;
    const point = canvasCoords(e);
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);

    if (selection) {
      const hit = hitTest(point, selection);
      if (hit?.kind === 'rotate') {
        dragRef.current = {
          kind: 'rotate',
          initialAngle: selection.angle,
          initialPointerAngle: Math.atan2(
            point.y - selection.cy,
            point.x - selection.cx,
          ),
        };
        return;
      }
      if (hit?.kind === 'resize') {
        dragRef.current = {
          kind: 'resize',
          corner: hit.corner,
          initial: { ...selection },
        };
        return;
      }
      if (hit?.kind === 'body') {
        dragRef.current = {
          kind: 'move',
          grabCx: selection.cx,
          grabCy: selection.cy,
          grabX: point.x,
          grabY: point.y,
        };
        return;
      }
      // Clicked outside the rect — start drawing a new one.
    }

    dragRef.current = { kind: 'draw', startX: point.x, startY: point.y };
    setSelection({ cx: point.x, cy: point.y, w: 0, h: 0, angle: 0 });
  }

  function onPointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const point = canvasCoords(e);

    if (drag.kind === 'draw') {
      const x0 = Math.min(drag.startX, point.x);
      const y0 = Math.min(drag.startY, point.y);
      const w = Math.abs(point.x - drag.startX);
      const h = Math.abs(point.y - drag.startY);
      setSelection({ cx: x0 + w / 2, cy: y0 + h / 2, w, h, angle: 0 });
      return;
    }

    if (drag.kind === 'move' && selection) {
      setSelection({
        ...selection,
        cx: drag.grabCx + (point.x - drag.grabX),
        cy: drag.grabCy + (point.y - drag.grabY),
      });
      return;
    }

    if (drag.kind === 'rotate' && selection) {
      const now = Math.atan2(point.y - selection.cy, point.x - selection.cx);
      setSelection({
        ...selection,
        angle: drag.initialAngle + (now - drag.initialPointerAngle),
      });
      return;
    }

    if (drag.kind === 'resize' && selection) {
      // Resize is center-anchored: the dragged corner moves to the
      // pointer's position in the rect's local frame; the opposite
      // handle's local position implies the new width/height. Center
      // stays put — admins can drag the body to recentre.
      const initial = drag.initial;
      const local = toLocal(point, initial);
      let { w, h } = initial;
      switch (drag.corner) {
        case 'tl':
        case 'tr':
        case 'bl':
        case 'br':
          w = Math.max(6, Math.abs(local.x) * 2);
          h = Math.max(6, Math.abs(local.y) * 2);
          break;
        case 't':
        case 'b':
          h = Math.max(6, Math.abs(local.y) * 2);
          break;
        case 'l':
        case 'r':
          w = Math.max(6, Math.abs(local.x) * 2);
          break;
      }
      setSelection({ ...initial, w, h });
      return;
    }
  }

  function onPointerUp(e: ReactPointerEvent<HTMLCanvasElement>) {
    dragRef.current = null;
    try {
      (e.target as HTMLCanvasElement).releasePointerCapture(e.pointerId);
    } catch {
      /* no-op */
    }
  }

  // ─── Edit operations ──────────────────────────────────────────────
  function pushHistory(dataUrl: string) {
    setHistory((prev) => {
      const next = prev.slice(0, historyIndex + 1);
      next.push(dataUrl);
      while (next.length > 25) next.shift();
      return next;
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 24));
  }

  function applyDeleteSection() {
    const canvas = canvasRef.current;
    if (!canvas || !selection) return;
    if (selection.w < 2 || selection.h < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.translate(selection.cx, selection.cy);
    ctx.rotate(selection.angle);
    ctx.fillStyle = bgColor;
    ctx.fillRect(
      -selection.w / 2,
      -selection.h / 2,
      selection.w,
      selection.h,
    );
    ctx.restore();
    pushHistory(canvas.toDataURL('image/png'));
    setSelection(null);
  }

  function applyCropToSelection() {
    const canvas = canvasRef.current;
    if (!canvas || !selection) return;
    // Rotated crop is out of scope — the button is disabled in that case.
    if (Math.abs(selection.angle) > 1e-6) return;
    if (selection.w < 10 || selection.h < 10) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const x = Math.round(selection.cx - selection.w / 2);
    const y = Math.round(selection.cy - selection.h / 2);
    const w = Math.round(selection.w);
    const h = Math.round(selection.h);
    const cropped = ctx.getImageData(x, y, w, h);
    canvas.width = w;
    canvas.height = h;
    ctx.putImageData(cropped, 0, 0);
    const overlay = overlayRef.current;
    if (overlay) {
      overlay.width = w;
      overlay.height = h;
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

  function resetAngle() {
    if (!selection) return;
    setSelection({ ...selection, angle: 0 });
  }

  async function save() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSaving(true);
    setError(null);
    try {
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

  const cropDisabled =
    !selection ||
    saving ||
    Math.abs(selection?.angle ?? 0) > 1e-6;
  const angleDeg = selection
    ? ((selection.angle * 180) / Math.PI).toFixed(1)
    : '0.0';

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
            Edit image · move / resize / rotate the container, then delete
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
          Drag on an empty area to draw the container. Then move it, resize
          it with any of the eight handles, or rotate it with the handle
          above the top edge. Click <strong>Delete section</strong> to cut
          the pixels inside the container (filled with the background
          colour). Do NOT paint over genuine product stamping, model codes
          or manufacturer branding — that would misrepresent the item.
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

          <aside className="w-full shrink-0 lg:w-60">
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

              <div className="rounded border border-brand-card-border/60 bg-brand-navy/40 px-2 py-2 text-[0.68rem] text-brand-cream/70">
                <div>Selection angle: <strong>{angleDeg}°</strong></div>
                {selection && (
                  <button
                    type="button"
                    onClick={resetAngle}
                    className="mt-1 w-full rounded border border-brand-card-border px-2 py-0.5 text-[0.65rem] hover:bg-brand-navy/60"
                  >
                    Reset angle
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={applyDeleteSection}
                disabled={!selection || saving}
                className="w-full rounded bg-rose-600 px-3 py-2 text-[0.75rem] font-medium text-white hover:bg-rose-500 disabled:opacity-40"
              >
                Delete section
              </button>
              <button
                type="button"
                onClick={applyCropToSelection}
                disabled={cropDisabled}
                title={
                  cropDisabled && selection && Math.abs(selection.angle) > 1e-6
                    ? 'Crop is only available when the container is not rotated.'
                    : undefined
                }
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
                  Writes a new file next to the original. The original is
                  kept untouched.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
