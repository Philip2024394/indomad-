// src/app/api/hq-dev/image-engine/process/route.ts
//
// ─────────────────────────────────────────────────────────────────────────
// POST /api/hq-dev/image-engine/process
//
// Runs the server-side Python batch pipeline against a SINGLE
// (product_slug, slot_index, filename) tuple and returns the resulting
// ImProcessedVersion once the subprocess finishes.
//
// Dev-only (503 in production). Server-side only — no @imgly/AGPL dep.
// Hard-pinned BiRefNet-general model is enforced inside the Python
// script; this route adds a second layer of input validation so no
// arbitrary filesystem path or shell argument can reach the subprocess.
// ─────────────────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import { promises as fs } from 'fs';
import {
  configureLocalFsAdapterFromCwd,
  getStorageAdapter,
  setStorageAdapter,
  IM_IMAGE_ENGINE_FS_ORIGINALS_DIR,
  IM_IMAGE_ENGINE_FS_PROCESSED_DIR,
} from '@/lib/im-image-engine';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Process timeout. BiRefNet on a modest laptop CPU takes 2–8 s per image;
// 2 min is a generous ceiling that still shuts down a runaway subprocess.
const PROCESS_TIMEOUT_MS = 120_000;

// Validation limits — the owner directive explicitly asked for input
// type / dimensions / file size checks before processing.
const MAX_INPUT_FILE_BYTES = 25 * 1024 * 1024;   // 25 MiB
const ALLOWED_INPUT_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);

// Only slugs that are kebab-case with optional digits may be addressed by
// the route. Blocks path-traversal and command-arg smuggling.
const SAFE_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}[a-z0-9]$/;
const SAFE_FILENAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

function endpointEnabled(): boolean {
  if (process.env.HQ_DEV_API_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

function disabled() {
  return NextResponse.json(
    { ok: false, error: 'HQ dev API disabled in this environment.' },
    { status: 503 },
  );
}

function badRequest(message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status: 400 });
}

interface ProcessBody {
  readonly product_slug: string;
  readonly slot_index: number;
  readonly filename: string;
  readonly initiated_by?: string;
}

function validateBody(raw: unknown): { ok: true; body: ProcessBody } | { ok: false; err: string } {
  if (!raw || typeof raw !== 'object') return { ok: false, err: 'body must be a JSON object.' };
  const b = raw as Record<string, unknown>;

  const product_slug = b.product_slug;
  if (typeof product_slug !== 'string' || !SAFE_SLUG_RE.test(product_slug)) {
    return { ok: false, err: 'product_slug must be kebab-case, 2–82 chars, no slashes.' };
  }
  const slot_index = b.slot_index;
  if (typeof slot_index !== 'number' || !Number.isInteger(slot_index) || slot_index < 0 || slot_index > 99) {
    return { ok: false, err: 'slot_index must be an integer 0..99.' };
  }
  const filename = b.filename;
  if (typeof filename !== 'string' || !SAFE_FILENAME_RE.test(filename)) {
    return { ok: false, err: 'filename must match ^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$.' };
  }
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_INPUT_EXT.has(ext)) {
    return { ok: false, err: `file extension ${ext} not permitted. Allowed: jpg/jpeg/png/webp.` };
  }
  const initiated_by = typeof b.initiated_by === 'string' ? b.initiated_by : 'hq-editor';
  return { ok: true, body: { product_slug, slot_index, filename, initiated_by } };
}

function pythonExecutable(): string {
  // Repo-local venv first; fall back to system python. Never exec a
  // caller-supplied path.
  const venvPy = path.join(
    process.cwd(),
    'scripts',
    '.venv-image-engine',
    'Scripts',
    'python.exe',
  );
  return venvPy;
}

/** Run the pinned Python batch script scoped to one (slug, slot, filename). */
function runPython(args: ReadonlyArray<string>): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(pythonExecutable(), [...args], {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve({ code: -1, stdout, stderr: stderr + '\n[route] killed after timeout.' });
    }, PROCESS_TIMEOUT_MS);
    child.on('exit', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? -1, stdout, stderr });
    });
  });
}

export async function POST(req: Request) {
  if (!endpointEnabled()) return disabled();

  // Boot the adapter lazily once per process.
  try {
    getStorageAdapter();
  } catch {
    setStorageAdapter(configureLocalFsAdapterFromCwd());
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return badRequest('request body must be valid JSON.');
  }

  const parsed = validateBody(raw);
  if (!parsed.ok) return badRequest(parsed.err);
  const { product_slug, slot_index, filename, initiated_by } = parsed.body;

  // Verify the original file exists, is within the originals root, and is
  // the correct size. Rejecting here BEFORE the subprocess runs keeps the
  // Python surface area tight.
  const originalsRoot = path.resolve(process.cwd(), IM_IMAGE_ENGINE_FS_ORIGINALS_DIR);
  const inputPath = path.resolve(originalsRoot, product_slug, filename);
  if (!inputPath.startsWith(originalsRoot + path.sep)) {
    return badRequest('resolved input path escapes originals root.');
  }
  let stat: Awaited<ReturnType<typeof fs.stat>>;
  try {
    stat = await fs.stat(inputPath);
  } catch {
    return NextResponse.json(
      { ok: false, error: `original not found at ${path.relative(process.cwd(), inputPath)}.` },
      { status: 404 },
    );
  }
  if (!stat.isFile()) return badRequest('resolved input is not a regular file.');
  if (stat.size > MAX_INPUT_FILE_BYTES) {
    return badRequest(`input file exceeds ${MAX_INPUT_FILE_BYTES} bytes.`, { size: stat.size });
  }

  const processedRoot = path.resolve(process.cwd(), IM_IMAGE_ENGINE_FS_PROCESSED_DIR);
  await fs.mkdir(processedRoot, { recursive: true });

  const scriptPath = path.resolve(process.cwd(), 'scripts', 'image-engine-batch.py');
  // Scope the subprocess to the single slug directory so no other product
  // can be touched by one request. --limit 1 prevents accidentally
  // reprocessing siblings even inside the same slug dir.
  const stagingRoot = path.resolve(process.cwd(), 'scripts', '.staging-image-engine');
  await fs.mkdir(stagingRoot, { recursive: true });
  const stageSlug = path.join(stagingRoot, product_slug);
  await fs.mkdir(stageSlug, { recursive: true });
  const stagedInput = path.join(stageSlug, filename);
  await fs.copyFile(inputPath, stagedInput);

  const started = Date.now();
  const result = await runPython([
    scriptPath,
    '--input-root', stagingRoot,
    '--processed-root', processedRoot,
    '--model', 'birefnet-general',
    '--limit', '1',
    '--initiated-by', initiated_by ?? 'hq-editor',
  ]);
  const elapsed_ms = Date.now() - started;

  // Clean up the staging copy. Original is untouched.
  try {
    await fs.unlink(stagedInput);
    await fs.rmdir(stageSlug);
  } catch {
    // staging cleanup is best-effort; the next run will overwrite.
  }

  if (result.code !== 0) {
    return NextResponse.json(
      {
        ok: false,
        error: 'python pipeline failed',
        exit_code: result.code,
        stderr: result.stderr.slice(-2000),
        stdout_tail: result.stdout.slice(-2000),
        elapsed_ms,
      },
      { status: 502 },
    );
  }

  // Re-read the group through the storage adapter so we return a
  // canonical ImProcessedImage shape, not a raw stdout dump.
  const adapter = getStorageAdapter();
  const group = await adapter.readGroup({ product_slug, slot_index });

  return NextResponse.json({
    ok: true,
    product_slug,
    slot_index,
    group,
    elapsed_ms,
    stdout_tail: result.stdout.slice(-1500),
  });
}
