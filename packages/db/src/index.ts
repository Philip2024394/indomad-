/**
 * @indoniseamade/db
 *
 * Source-only package that ships the Phase 1 SQL schema, RLS policies and
 * triggers as plain `.sql` files under `./migrations`. It intentionally
 * provides NO runtime client — the local foundation never opens a Supabase
 * connection and the files here are not applied to any database.
 *
 * Downstream code may read the file paths for documentation purposes only.
 */

import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));

export const MIGRATIONS_DIR = path.resolve(here, '..', 'migrations');

export const MIGRATIONS = [
  '001_schema.sql',
  '002_rls.sql',
  '003_triggers.sql',
] as const;

export type MigrationName = (typeof MIGRATIONS)[number];

export const PHASE_1_TABLE_COUNT = 29;
