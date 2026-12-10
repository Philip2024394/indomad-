import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MIGRATIONS, PHASE_1_TABLE_COUNT } from '../src/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(here, '..', 'migrations');

describe('@indoniseamade/db migration files', () => {
  for (const name of MIGRATIONS) {
    it(`${name} exists and is non-empty`, () => {
      const p = path.join(migrationsDir, name);
      expect(fs.existsSync(p)).toBe(true);
      expect(fs.statSync(p).size).toBeGreaterThan(100);
    });
  }

  it('001_schema.sql declares exactly 29 tables in schema imade', () => {
    const body = fs.readFileSync(path.join(migrationsDir, '001_schema.sql'), 'utf8');
    const createTableMatches = body.match(/^\s*create\s+table\s+(?!if\s+not\s+exists\s+)/gim) ?? [];
    expect(createTableMatches.length).toBe(PHASE_1_TABLE_COUNT);
  });

  it('002_rls.sql enables RLS on every Phase 1 table', () => {
    const body = fs.readFileSync(path.join(migrationsDir, '002_rls.sql'), 'utf8');
    const enables = body.match(/alter\s+table\s+\w+\s+enable\s+row\s+level\s+security/gi) ?? [];
    expect(enables.length).toBe(PHASE_1_TABLE_COUNT);
  });

  it('003_triggers.sql installs the zero-fabrication and fee-tier guards', () => {
    const body = fs.readFileSync(path.join(migrationsDir, '003_triggers.sql'), 'utf8');
    expect(body).toMatch(/guard_zero_fabrication/);
    expect(body).toMatch(/guard_fee_tier/);
    expect(body).toMatch(/guard_attribution_window/);
    expect(body).toMatch(/may_release_supplier_contact/);
  });
});
