# ADR-0001 — Scope A local foundation

- **Status**: Accepted (Founder approval 2026-12-11).
- **Context**: Separate the technical foundation from the commercial launch per
  `indoniseamade-build-readiness.md` §I.
- **Decision**: Build a local pnpm + Turborepo monorepo (`indoniseamade-app`)
  with a Next.js 15 landing page, config and domain stubs, and the Phase 1 SQL
  schema / RLS / triggers as files only. No external accounts. No live
  credentials. No deployed database.
- **Consequences**:
  - All commercial-model values live in `@indoniseamade/config` with status
    `BETA_PLACEHOLDER_UNSIGNED` and require Founder sign-off per §I before any
    production use.
  - The `/api/preview-submit` endpoint is a dev-only no-op; it refuses in
    production with HTTP 503.
  - Database migrations are version-controlled files; applying them requires a
    separate Scope-B authorisation and a dev Supabase project.
  - Cross-product boundary preserved: NEX and Dateflow are untouched; no shared
    remotes or credentials.
