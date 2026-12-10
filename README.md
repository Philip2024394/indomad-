# IndoniseaMade

> Buyer-first Indonesian sourcing platform. **Discover. Source. Buy from Indonesia.**

## Status

**LOCAL FOUNDATION ONLY — not for production.** This repository is the Scope-A greenfield technical foundation authorised by the Founder on 2026-12-11. It contains:

- A working Next.js 15 landing page using the approved §H design.
- Configuration and domain stubs matching §C of the build-readiness proposal.
- The 29-table Phase 1 SQL schema, RLS policies and triggers **as local files only**. Nothing has been applied to any database.

It explicitly does **not** contain:

- Any production or development Supabase project connection.
- Any GitHub remote.
- Any live payment, email, AI or supplier credentials.
- Any supplier, customer or payment data.

## Governance

All work in this repository is subject to:

- `C:\Users\Victus\indoniseamade-build-readiness.md` (Scope A authority limits, §D D1-D12 governance gates).
- `C:\Users\Victus\indoniseamade-v1.3-revision.md` (greenfield blueprint).
- `C:\Users\Victus\indoniseamade.md` (blueprint v1.3, UNAPPROVED DRAFT — kept for reference).

**Separate from NEX and Dateflow.** Never share credentials, remotes, Supabase projects or legal entities across those products.

## Prerequisites

- Node.js >= 20.11.0
- pnpm 10.22.0 (via Corepack recommended)

## Install & run

```bash
pnpm install
pnpm --filter @indoniseamade/web dev      # http://localhost:3000
pnpm build
pnpm lint
pnpm typecheck
pnpm test
```

## Layout

```
indoniseamade-app/
├── apps/
│   └── web/              Next.js 15 App Router, landing page, dev API stubs
├── packages/
│   ├── config/           Commercial-config keys & default placeholders (BETA — unsigned)
│   ├── domain/           Zod schemas & shared domain types (free-tier, standard, bespoke)
│   └── db/               29-table SQL schema + RLS + triggers (files only — nothing deployed)
├── docs/
│   ├── adr/              Architecture decision records
│   └── brand/            Original brand assets and design reference
└── .github/workflows/    CI (build + lint + typecheck + test)
```

## What is NOT implemented

- Any Supabase client.
- Any real payment / email / AI integration.
- Any supplier or customer data flow.
- Phase 1 business logic (tier routing, success-fee calculation, attribution).
- Admin / HQ surfaces (80 screens total; this is just the landing page).

Nothing in this repository should be read as a commitment to the commercial blueprint. The commercial model and legal review remain open per the build-readiness §I sign-off register.
