-- ======================================================================
-- IndoniseaMade — Phase 1 schema (29 tables)
--
-- STATUS: LOCAL FILE ONLY. This file is not applied to any database in the
-- Scope-A local foundation. It documents the intended Phase 1 shape for
-- review and later application against a Founder-approved dev Supabase
-- project.
--
-- Target engine: PostgreSQL 15+ (Supabase).
--
-- Governance references:
--   - indoniseamade-v1.3-revision.md §5, §10, §12, §14
--   - indoniseamade-build-readiness.md §C (configurability), §D (governance)
--   - indoniseamade.md §17.C (DB integrity rules) — UNAPPROVED DRAFT
-- ======================================================================

-- Extensions (Supabase-standard)
create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- Dedicated schema so Supabase `auth` / `storage` remain untouched.
create schema if not exists imade;
set search_path to imade, public;

-- ----------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------

create type pipeline_type as enum ('FREE_HQ', 'PAID_STANDARD', 'PAID_BESPOKE');

create type free_hq_state as enum (
  'RECEIVED',
  'AWAITING_REVIEW',
  'ASSIGNED',
  'RESEARCHING',
  'AWAITING_APPROVAL',
  'READY_TO_SEND',
  'SENT',
  'ON_HOLD',
  'DECLINED',
  'WITHDRAWN'
);

create type staff_role as enum (
  'FOUNDER',
  'COUNTRY_LEAD',
  'SENIOR_RESEARCHER',
  'RESEARCHER',
  'QA',
  'FINANCE',
  'SUPPORT'
);

create type supplier_type as enum (
  'MANUFACTURER',
  'WORKSHOP',
  'TRADER',
  'DISTRIBUTOR',
  'AGENT',
  'MARKETPLACE_SELLER'
);

create type export_readiness as enum (
  'NIB_ONLY',
  'NIB_PLUS_PRACTICE',
  'ESTABLISHED_EXPORTER'
);

create type supplier_response_status as enum (
  'CONTACTED',
  'RESPONDED',
  'DECLINED',
  'UNREACHABLE'
);

create type invoice_status as enum (
  'PENDING',
  'SENT',
  'PAID',
  'VOID',
  'DISPUTED'
);

create type credit_reason as enum (
  'SLA_MISS',
  'ZERO_FABRICATION_BREACH',
  'OPERATIONAL_FAILURE'
);

create type evidence_tier as enum ('L0', 'L1', 'L2', 'L3', 'L4', 'L5');

-- ----------------------------------------------------------------------
-- 1) user_account
-- ----------------------------------------------------------------------
create table user_account (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  display_name text not null,
  is_staff boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 2) user_profile
-- ----------------------------------------------------------------------
create table user_profile (
  user_id uuid primary key references user_account(id) on delete cascade,
  given_name text,
  family_name text,
  company_name text,
  country_code char(2),
  phone_e164 text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 3) user_role
-- ----------------------------------------------------------------------
create table user_role (
  user_id uuid not null references user_account(id) on delete cascade,
  role staff_role not null,
  granted_at timestamptz not null default now(),
  granted_by uuid references user_account(id),
  primary key (user_id, role)
);

-- ----------------------------------------------------------------------
-- 4) user_session
-- ----------------------------------------------------------------------
create table user_session (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references user_account(id) on delete cascade,
  issued_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  ip_address inet,
  user_agent text
);
create index on user_session (user_id, revoked_at);

-- ----------------------------------------------------------------------
-- 5) mfa_factor
-- ----------------------------------------------------------------------
create table mfa_factor (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references user_account(id) on delete cascade,
  factor_type text not null check (factor_type in ('TOTP', 'WEBAUTHN')),
  secret_ciphertext bytea,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

-- ----------------------------------------------------------------------
-- 6) country_code
-- ----------------------------------------------------------------------
create table country_code (
  code char(2) primary key,
  name text not null,
  enabled_for_buyer boolean not null default false
);

-- ----------------------------------------------------------------------
-- 7) taxonomy_category
-- ----------------------------------------------------------------------
create table taxonomy_category (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references taxonomy_category(id),
  slug text not null unique,
  display_name text not null,
  enabled boolean not null default false,
  version_pin text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 8) commercial_config
-- Founder-only writes (enforced by RLS in 002_rls.sql).
-- ----------------------------------------------------------------------
create table commercial_config (
  key text primary key,
  value jsonb not null,
  value_type text not null check (value_type in ('string', 'number', 'boolean', 'array')),
  status text not null default 'BETA_PLACEHOLDER_UNSIGNED',
  requires_founder_signoff boolean not null default true,
  requires_legal_review boolean not null default false,
  founder_signoff_ref text,
  effective_from timestamptz,
  version integer not null default 1,
  note text,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 9) buyer_enquiry
-- ----------------------------------------------------------------------
create table buyer_enquiry (
  id uuid primary key default gen_random_uuid(),
  pipeline_type pipeline_type not null,
  buyer_user_id uuid references user_account(id),
  buyer_email citext not null,
  buyer_name text not null,
  buyer_company text,
  buyer_country char(2) not null references country_code(code),
  summary text not null check (char_length(summary) between 20 and 5000),
  product_count int not null check (product_count between 1 and 10),
  consent_panel_version text not null,
  terms_version text not null,
  fee_terms_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on buyer_enquiry (pipeline_type, created_at desc);

-- ----------------------------------------------------------------------
-- 10) enquiry_item
-- ----------------------------------------------------------------------
create table enquiry_item (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references buyer_enquiry(id) on delete cascade,
  position int not null check (position between 1 and 10),
  title text not null,
  description text not null,
  target_taxonomy_id uuid references taxonomy_category(id),
  target_moq int,
  target_lead_time_days int,
  notes text,
  unique (enquiry_id, position)
);

-- ----------------------------------------------------------------------
-- 11) enquiry_attachment
-- ----------------------------------------------------------------------
create table enquiry_attachment (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references buyer_enquiry(id) on delete cascade,
  storage_key text not null,
  filename text not null,
  size_bytes bigint not null check (size_bytes > 0),
  mime_type text not null,
  virus_scan_state text not null default 'PENDING' check (virus_scan_state in ('PENDING','CLEAN','INFECTED','ERROR')),
  uploaded_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 12) free_research_task
-- ----------------------------------------------------------------------
create table free_research_task (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null unique references buyer_enquiry(id) on delete cascade,
  state free_hq_state not null default 'RECEIVED',
  assigned_researcher_id uuid references user_account(id),
  sla_business_days int not null,
  envelope_week_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz
);
create index on free_research_task (state, created_at);

-- ----------------------------------------------------------------------
-- 13) free_research_source
-- Zero-fabrication: at least one row is required before a task can leave
-- AWAITING_APPROVAL. See 003_triggers.sql.
-- ----------------------------------------------------------------------
create table free_research_source (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references free_research_task(id) on delete cascade,
  candidate_name text not null,
  evidence_url text,
  evidence_tier evidence_tier not null,
  captured_by uuid not null references user_account(id),
  captured_at timestamptz not null default now()
);
create index on free_research_source (task_id);

-- ----------------------------------------------------------------------
-- 14) supplier
-- ----------------------------------------------------------------------
create table supplier (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  trading_name text,
  country_code char(2) not null references country_code(code),
  city text,
  website text,
  nib_registered boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 15) supplier_contact
-- Released to a buyer only via supplier_introduction + introduction_consent.
-- ----------------------------------------------------------------------
create table supplier_contact (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references supplier(id) on delete cascade,
  contact_name text,
  role_title text,
  email citext,
  phone_e164 text,
  whatsapp_e164 text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 16) supplier_classification — §9.C 10 compulsory fields
-- ----------------------------------------------------------------------
create table supplier_classification (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references supplier(id) on delete cascade,
  task_id uuid references free_research_task(id) on delete set null,
  business_identity text not null,                              -- 1
  supplier_type supplier_type not null,                         -- 2
  manufacturing_capability text not null,                       -- 3
  moq int not null check (moq >= 0),                            -- 4
  unit_price_idr bigint not null check (unit_price_idr >= 0),   -- 5
  lead_time_days int not null check (lead_time_days > 0),       -- 6
  export_experience text not null,                              -- 7
  export_readiness export_readiness not null,                   -- 8
  response_status supplier_response_status not null,            -- 9
  response_date timestamptz not null,                           -- 10
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on supplier_classification (supplier_id);

-- ----------------------------------------------------------------------
-- 17) supplier_evidence
-- ----------------------------------------------------------------------
create table supplier_evidence (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references supplier(id) on delete cascade,
  tier evidence_tier not null,
  source_url text,
  captured_by uuid not null references user_account(id),
  captured_at timestamptz not null default now(),
  note text
);

-- ----------------------------------------------------------------------
-- 18) supplier_introduction
-- 12-month attribution window pinned at introduction time.
-- ----------------------------------------------------------------------
create table supplier_introduction (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references buyer_enquiry(id),
  supplier_id uuid not null references supplier(id),
  buyer_user_id uuid references user_account(id),
  introduced_at timestamptz not null default now(),
  attribution_expires_at timestamptz not null,
  fee_percent_pinned numeric(5,2) not null,
  fee_terms_version_pinned text not null,
  unique (enquiry_id, supplier_id)
);
create index on supplier_introduction (buyer_user_id);

-- ----------------------------------------------------------------------
-- 19) introduction_consent — §6.F buyer consent panel
-- ----------------------------------------------------------------------
create table introduction_consent (
  id uuid primary key default gen_random_uuid(),
  introduction_id uuid not null references supplier_introduction(id) on delete cascade,
  buyer_user_id uuid references user_account(id),
  consent_panel_version text not null,
  fee_terms_version text not null,
  consent_given_at timestamptz not null default now(),
  consent_ip inet,
  consent_user_agent text
);
create index on introduction_consent (introduction_id);

-- ----------------------------------------------------------------------
-- 20) paid_report (Standard / Bespoke)
-- ----------------------------------------------------------------------
create table paid_report (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null unique references buyer_enquiry(id),
  pipeline_type pipeline_type not null check (pipeline_type in ('PAID_STANDARD','PAID_BESPOKE')),
  product_count int not null check (product_count between 1 and 10),
  researcher_id uuid references user_account(id),
  qa_id uuid references user_account(id),
  published_at timestamptz,
  classification_complete boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 21) report_section
-- ----------------------------------------------------------------------
create table report_section (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references paid_report(id) on delete cascade,
  section_slug text not null,
  display_order int not null,
  body_markdown text,
  unique (report_id, section_slug)
);

-- ----------------------------------------------------------------------
-- 22) report_coverage
-- ----------------------------------------------------------------------
create table report_coverage (
  report_id uuid primary key references paid_report(id) on delete cascade,
  covered_items jsonb not null default '[]'::jsonb,
  excluded_items jsonb not null default '[]'::jsonb,
  limitations text,
  generated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 23) fee_invoice — Free-tier proceed case only
-- ----------------------------------------------------------------------
create table fee_invoice (
  id uuid primary key default gen_random_uuid(),
  introduction_id uuid not null references supplier_introduction(id),
  agreed_product_price_pence bigint not null check (agreed_product_price_pence >= 0),
  fee_percent numeric(5,2) not null check (fee_percent >= 0 and fee_percent <= 100),
  fee_amount_pence bigint not null check (fee_amount_pence >= 0),
  currency char(3) not null default 'GBP' check (currency = 'GBP'),
  status invoice_status not null default 'PENDING',
  issued_at timestamptz not null default now(),
  paid_at timestamptz,
  fee_terms_version text not null,
  unique (introduction_id)
);

-- ----------------------------------------------------------------------
-- 24) fee_transaction
-- ----------------------------------------------------------------------
create table fee_transaction (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references fee_invoice(id) on delete cascade,
  provider text not null,
  provider_ref text,
  amount_pence bigint not null check (amount_pence >= 0),
  recorded_at timestamptz not null default now(),
  reconciled boolean not null default false
);

-- ----------------------------------------------------------------------
-- 25) service_recovery_credit — no cash refunds, credits only
-- ----------------------------------------------------------------------
create table service_recovery_credit (
  id uuid primary key default gen_random_uuid(),
  buyer_user_id uuid not null references user_account(id),
  amount_pence bigint not null check (amount_pence > 0),
  reason credit_reason not null,
  expires_at timestamptz not null,
  consumed boolean not null default false,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  -- DB-enforced: must be a credit, never a cash movement.
  constraint credit_not_cash check (amount_pence > 0)
);

-- ----------------------------------------------------------------------
-- 26) capacity_envelope
-- ----------------------------------------------------------------------
create table capacity_envelope (
  id uuid primary key default gen_random_uuid(),
  week_id text not null unique,
  free_weekly_cap int not null check (free_weekly_cap >= 0),
  standard_daily_cap int not null check (standard_daily_cap >= 0),
  bespoke_daily_cap int not null check (bespoke_daily_cap >= 0),
  set_by_founder_at timestamptz not null default now(),
  note text
);

-- ----------------------------------------------------------------------
-- 27) sla_config_snapshot — pinned per enquiry
-- ----------------------------------------------------------------------
create table sla_config_snapshot (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null unique references buyer_enquiry(id) on delete cascade,
  free_sla_business_days int,
  standard_sla_business_days int,
  bespoke_quote_sla_business_days int,
  captured_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------
-- 28) audit_log
-- ----------------------------------------------------------------------
create table audit_log (
  id bigserial primary key,
  occurred_at timestamptz not null default now(),
  actor_user_id uuid references user_account(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before jsonb,
  after jsonb,
  ip_address inet,
  user_agent text,
  note text
);
create index on audit_log (entity_type, entity_id);
create index on audit_log (actor_user_id, occurred_at desc);

-- ----------------------------------------------------------------------
-- 29) system_notification
-- ----------------------------------------------------------------------
create table system_notification (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid not null references user_account(id) on delete cascade,
  kind text not null,
  subject text not null,
  body text not null,
  sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ======================================================================
-- Count assertion: 29 user tables in schema `imade`.
-- ======================================================================
do $$
declare
  n int;
begin
  select count(*) into n
  from pg_tables where schemaname = 'imade';
  if n <> 29 then
    raise exception 'Expected 29 tables in schema imade, found %', n;
  end if;
end$$;
