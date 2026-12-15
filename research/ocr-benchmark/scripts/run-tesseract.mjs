// scripts/run-tesseract.mjs
//
// Stage 1 OCR benchmark — IndoniseaMade HQ image-translation research cycle
// 2026-12-14. Owner-approved: Option (a) Tesseract.js + argos baseline.
//
// What this does:
//   - Walks apps/web/public/product-images/<slug>/*.jpg
//   - For each image: runs Tesseract.js with `ind+eng` traineddata
//   - Records: file path, bytes, elapsed ms, mean word confidence,
//     low-confidence-word count, raw OCR text, detected words count
//   - Writes:
//       results/tesseract-raw.json     (full per-image record)
//       results/tesseract-summary.md   (human-readable overview)
//
// Honesty invariants:
//   - Input images are OPENED read-only via fs.readFile.
//   - No image is written, moved, re-encoded or renamed.
//   - No network calls beyond Tesseract.js's first-run language-pack fetch
//     (cached under node_modules/tesseract.js-core on repeat runs).
//   - If OCR fails for an image, the error is recorded in that image's
//     record — the batch continues. We never substitute a "mock" result.
//
// Run from the ocr-benchmark/ folder:
//   node scripts/run-tesseract.mjs

import { createWorker } from 'tesseract.js';
import { readFile, readdir, stat, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..', '..');
const IMAGES_ROOT = path.join(REPO_ROOT, 'apps', 'web', 'public', 'product-images');
const RESULTS_DIR = path.join(SCRIPT_DIR, '..', 'results');

const LOW_CONF_THRESHOLD = 70; // Tesseract word confidence 0–100

async function collectImages() {
  const slugs = await readdir(IMAGES_ROOT);
  const out = [];
  for (const slug of slugs) {
    const dir = path.join(IMAGES_ROOT, slug);
    const s = await stat(dir);
    if (!s.isDirectory()) continue;
    const files = (await readdir(dir)).filter((f) => f.toLowerCase().endsWith('.jpg'));
    files.sort();
    for (const f of files) {
      out.push({ slug, file: f, abs: path.join(dir, f) });
    }
  }
  return out;
}

async function main() {
  if (!existsSync(RESULTS_DIR)) await mkdir(RESULTS_DIR, { recursive: true });
  console.log('Collecting images from', IMAGES_ROOT);
  const images = await collectImages();
  console.log(`Found ${images.length} images across ${new Set(images.map((i) => i.slug)).size} slugs.`);

  console.log('Warming Tesseract.js worker (lang pack download on first run)...');
  const worker = await createWorker(['ind', 'eng']);

  const records = [];
  let i = 0;
  for (const img of images) {
    i += 1;
    const bytes = (await stat(img.abs)).size;
    const buf = await readFile(img.abs);
    const t0 = performance.now();
    let rec = {
      index: i,
      slug: img.slug,
      file: img.file,
      bytes,
      elapsed_ms: null,
      ocr_text: null,
      word_count: null,
      mean_confidence: null,
      low_conf_words: null,
      error: null,
    };
    try {
      const { data } = await worker.recognize(buf, {}, { blocks: true });
      const elapsed = performance.now() - t0;
      // Walk block → paragraph → line → word to collect confidences.
      const words = [];
      for (const blk of data.blocks ?? []) {
        for (const para of blk.paragraphs ?? []) {
          for (const line of para.lines ?? []) {
            for (const w of line.words ?? []) words.push(w);
          }
        }
      }
      const confs = words.map((w) => w.confidence).filter((c) => typeof c === 'number');
      const mean = confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : null;
      const lowCount = confs.filter((c) => c < LOW_CONF_THRESHOLD).length;
      rec.elapsed_ms = Math.round(elapsed);
      rec.ocr_text = (data.text ?? '').trim();
      rec.word_count = words.length;
      rec.mean_confidence = mean === null ? null : +mean.toFixed(2);
      rec.low_conf_words = lowCount;
      console.log(
        `  [${i}/${images.length}] ${img.slug}/${img.file} — ${rec.elapsed_ms}ms, ${rec.word_count} words, conf=${rec.mean_confidence ?? 'n/a'}`,
      );
    } catch (err) {
      rec.error = err instanceof Error ? err.message : String(err);
      rec.elapsed_ms = Math.round(performance.now() - t0);
      console.log(`  [${i}/${images.length}] ${img.slug}/${img.file} — ERROR: ${rec.error}`);
    }
    records.push(rec);
  }

  await worker.terminate();

  // Write JSON
  const rawPath = path.join(RESULTS_DIR, 'tesseract-raw.json');
  await writeFile(rawPath, JSON.stringify({ ran_at: new Date().toISOString(), engine: 'tesseract.js', langs: ['ind', 'eng'], records }, null, 2));
  console.log('Wrote', rawPath);

  // Markdown summary
  const okRecs = records.filter((r) => r.error === null);
  const errRecs = records.filter((r) => r.error !== null);
  const totalMs = records.reduce((a, r) => a + (r.elapsed_ms ?? 0), 0);
  const avgMs = okRecs.length ? Math.round(totalMs / okRecs.length) : 0;
  const confs = okRecs.map((r) => r.mean_confidence).filter((c) => typeof c === 'number');
  const avgConf = confs.length ? +(confs.reduce((a, b) => a + b, 0) / confs.length).toFixed(2) : null;

  const lines = [];
  lines.push('# Tesseract.js OCR benchmark — 2026-12-14');
  lines.push('');
  lines.push('- Engine: tesseract.js (WASM, LSTM `ind`+`eng`)');
  lines.push(`- Images: ${records.length} (${okRecs.length} OK, ${errRecs.length} errors)`);
  lines.push(`- Total elapsed: ${(totalMs / 1000).toFixed(1)} s`);
  lines.push(`- Mean per-image latency: ${avgMs} ms`);
  lines.push(`- Mean word-level confidence: ${avgConf ?? 'n/a'}`);
  lines.push('');
  lines.push('## Per-image results');
  lines.push('');
  lines.push('| # | slug / file | bytes | ms | words | conf | low-conf | preview |');
  lines.push('|---|---|---:|---:|---:|---:|---:|---|');
  for (const r of records) {
    const preview = (r.ocr_text ?? '').replace(/\s+/g, ' ').slice(0, 80).replace(/\|/g, '\\|');
    lines.push(
      `| ${r.index} | ${r.slug}/${r.file} | ${r.bytes} | ${r.elapsed_ms ?? '-'} | ${r.word_count ?? '-'} | ${r.mean_confidence ?? '-'} | ${r.low_conf_words ?? '-'} | ${r.error ? '**ERR:** ' + r.error : preview || '_(no text)_'} |`,
    );
  }
  const mdPath = path.join(RESULTS_DIR, 'tesseract-summary.md');
  await writeFile(mdPath, lines.join('\n') + '\n');
  console.log('Wrote', mdPath);
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
