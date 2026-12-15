-- ======================================================================
-- IndoniseaMade — IM chat + routing
--
-- STATUS: DRAFT · LOCAL FILE ONLY. NOT APPLIED to any database.
-- Owner authorisation 2026-12-15 — SECURITY + PERSISTENCE READINESS,
-- GUEST-FIRST CUSTOMER JOURNEY, LOCAL DIRECT TRADE / INTERNATIONAL
-- MANAGED TRADE.
--
-- This file is the plan-of-record that mirrors, in Postgres form, the
-- current JSON-backed dev stores at:
--   apps/web/data/im-chat-store.json
--   apps/web/data/hq-overrides.json              (product-level routing)
--   apps/web/data/hq-factory-overrides.json      (factory-level routing)
--
-- No automated migration tool runs this file. The owner will confirm a
-- Supabase project reference and schedule the apply separately. The
-- shape here is intentionally close to the TypeScript types in
--   apps/web/src/lib/im-chat/types.ts
--   apps/web/src/lib/im-cart/hq-overrides.ts
--   apps/web/src/lib/im-factory/hq-overrides.ts
-- so that the dev->prod swap is a thin adapter.
--
-- Security posture (owner-sealed):
--   1. Guests are anon users. They must present an opaque
--      guest_token to read/append on their own thread. We store
--      ONLY a SHA-256 hash of that token so a DB leak does not
--      surrender live session tokens.
--   2. HQ bypass is the service role only. No end-user JWT claim
--      grants cross-conversation access.
--   3. Routing records are append-only in spirit. The `routing`
--      JSONB column on im_chat_conversation is frozen at insert —
--      a trigger refuses UPDATE on that column.
--   4. Status transitions are enforced by both the application
--      (see src/lib/im-chat/server-store.ts setConversationStatus)
--      AND a trigger below. Both layers enforce the same algebra.
--   5. Rate limiting is still enforced at the edge
--      (src/lib/im-chat/rate-limit.ts). This file does not
--      replace it; a future Upstash/Redis swap is tracked
--      separately.
-- ======================================================================

set search_path to imade, public;

-- ----------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------
do $$ begin
  create type im_chat_status as enum (
    'OPEN',
    'HQ_REPLIED',
    'CLOSED',
    'WHATSAPP_INITIATED',
    'RESOLVED'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type im_chat_author_kind as enum ('buyer', 'hq');
exception when duplicate_object then null; end $$;

do $$ begin
  create type im_listing_kind as enum (
    'admin_listed',
    'independent_seller',
    'factory'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------
-- im_chat_conversation
-- Owner-sealed invariants:
--   - guest_token is NEVER stored in plaintext. Only the hex SHA-256.
--   - routing is FROZEN at create time (trigger enforces).
--   - status_history is append-only (trigger enforces).
-- ----------------------------------------------------------------------
create table if not exists im_chat_conversation (
  id                  text primary key,
  guest_token_sha256  text not null,
  guest_contact       jsonb not null,
  product             jsonb not null,
  routing             jsonb not null,
  status              im_chat_status not null default 'OPEN',
  status_history      jsonb not null default '[]'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- A soft index for HQ inbox ordering.
  last_message_at     timestamptz not null default now()
);
create index if not exists im_chat_conversation_updated_at_idx
  on im_chat_conversation (updated_at desc);
create index if not exists im_chat_conversation_status_idx
  on im_chat_conversation (status);
create index if not exists im_chat_conversation_token_idx
  on im_chat_conversation (guest_token_sha256);

-- ----------------------------------------------------------------------
-- im_chat_message — ordered, append-only.
-- ----------------------------------------------------------------------
create table if not exists im_chat_message (
  id              text primary key,
  conversation_id text not null references im_chat_conversation(id) on delete cascade,
  author_kind     im_chat_author_kind not null,
  author_name     text not null,
  body            text not null,
  created_at      timestamptz not null default now()
);
create index if not exists im_chat_message_conversation_idx
  on im_chat_message (conversation_id, created_at);

-- ----------------------------------------------------------------------
-- im_listing_routing_override — per-product HQ routing config.
-- ----------------------------------------------------------------------
create table if not exists im_listing_routing_override (
  product_id                 text primary key,
  listing_kind               im_listing_kind,
  seller_country_iso         char(2),
  whatsapp_number_e164       text,
  whatsapp_approved_at_iso   timestamptz,
  whatsapp_enabled           boolean,
  associated_factory_id      text,
  updated_at                 timestamptz not null default now(),
  updated_by                 text not null,
  constraint im_listing_routing_country_shape
    check (seller_country_iso ~ '^[A-Z]{2}$' or seller_country_iso is null),
  constraint im_listing_routing_e164_shape
    check (whatsapp_number_e164 ~ '^\+[0-9]{6,15}$' or whatsapp_number_e164 is null)
);

-- ----------------------------------------------------------------------
-- im_factory_routing — per-factory HQ routing config.
-- The IM_MOCK_FACTORIES catalogue remains the source of truth for
-- identity; this table carries ONLY the routing/approval fields.
-- ----------------------------------------------------------------------
create table if not exists im_factory_routing (
  factory_id                 text primary key,
  seller_country_iso         char(2) not null default 'ID',
  whatsapp_number_e164       text,
  whatsapp_approved_at_iso   timestamptz,
  whatsapp_enabled           boolean not null default false,
  updated_at                 timestamptz not null default now(),
  updated_by                 text not null,
  constraint im_factory_routing_country_shape
    check (seller_country_iso ~ '^[A-Z]{2}$'),
  constraint im_factory_routing_e164_shape
    check (whatsapp_number_e164 ~ '^\+[0-9]{6,15}$' or whatsapp_number_e164 is null),
  -- An approval timestamp without a number is a bug — refuse at DB layer.
  constraint im_factory_routing_approval_requires_number
    check (whatsapp_approved_at_iso is null or whatsapp_number_e164 is not null)
);

-- ----------------------------------------------------------------------
-- im_factory_routing_audit — append-only history for approvals/revocations.
-- ----------------------------------------------------------------------
create table if not exists im_factory_routing_audit (
  id              bigserial primary key,
  factory_id      text not null,
  action          text not null,  -- 'set_number' | 'approve' | 'revoke' | 'patch'
  reviewer        text not null,
  previous        jsonb,
  next            jsonb,
  note            text,
  created_at      timestamptz not null default now()
);
create index if not exists im_factory_routing_audit_factory_idx
  on im_factory_routing_audit (factory_id, created_at);

-- ======================================================================
-- Freeze triggers
-- ======================================================================

-- Routing on a conversation is frozen at create — never mutated by
-- status changes or by HQ reviewers. The audit-safe copy.
create or replace function im_chat_freeze_routing() returns trigger
language plpgsql as $$
begin
  if new.routing is distinct from old.routing then
    raise exception 'im_chat_conversation.routing is frozen after creation';
  end if;
  return new;
end $$;
drop trigger if exists im_chat_freeze_routing_trg on im_chat_conversation;
create trigger im_chat_freeze_routing_trg
  before update on im_chat_conversation
  for each row execute function im_chat_freeze_routing();

-- status_history is append-only. Shrinking or reordering is rejected.
create or replace function im_chat_status_history_append_only() returns trigger
language plpgsql as $$
begin
  if jsonb_array_length(new.status_history) < jsonb_array_length(old.status_history) then
    raise exception 'im_chat_conversation.status_history is append-only';
  end if;
  -- Elements already present must remain identical at their original index.
  for i in 0 .. jsonb_array_length(old.status_history) - 1 loop
    if old.status_history->i is distinct from new.status_history->i then
      raise exception 'im_chat_conversation.status_history is append-only';
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists im_chat_status_history_trg on im_chat_conversation;
create trigger im_chat_status_history_trg
  before update on im_chat_conversation
  for each row execute function im_chat_status_history_append_only();

-- Status transition algebra mirrors ALLOWED_STATUS_TRANSITIONS in
-- src/lib/im-chat/server-store.ts. Keep these two definitions in sync.
create or replace function im_chat_status_transition_guard() returns trigger
language plpgsql as $$
declare
  ok boolean;
begin
  if new.status = old.status then
    return new;
  end if;
  ok := case old.status
    when 'OPEN'               then new.status in ('HQ_REPLIED','CLOSED','RESOLVED')
    when 'HQ_REPLIED'         then new.status in ('OPEN','CLOSED','RESOLVED')
    when 'WHATSAPP_INITIATED' then new.status in ('RESOLVED','CLOSED')
    when 'CLOSED'             then new.status in ('OPEN','RESOLVED')
    when 'RESOLVED'           then false  -- terminal
    else false
  end;
  if not ok then
    raise exception 'invalid status transition: % → %', old.status, new.status;
  end if;
  return new;
end $$;
drop trigger if exists im_chat_status_transition_trg on im_chat_conversation;
create trigger im_chat_status_transition_trg
  before update on im_chat_conversation
  for each row execute function im_chat_status_transition_guard();

-- Messages are strictly append-only.
create or replace function im_chat_message_no_update() returns trigger
language plpgsql as $$
begin
  raise exception 'im_chat_message rows are immutable';
end $$;
drop trigger if exists im_chat_message_no_update_trg on im_chat_message;
create trigger im_chat_message_no_update_trg
  before update on im_chat_message
  for each row execute function im_chat_message_no_update();

-- ======================================================================
-- RLS
-- ======================================================================
alter table im_chat_conversation          enable row level security;
alter table im_chat_message               enable row level security;
alter table im_listing_routing_override   enable row level security;
alter table im_factory_routing            enable row level security;
alter table im_factory_routing_audit      enable row level security;

-- ---- Guest token helper ---------------------------------------------
-- The app sets a request-scoped setting `im.guest_token_sha256` after
-- authenticating the guest on the edge. Supabase PostgREST-style access
-- is NOT given to anon for these tables — all guest access flows
-- through the Next.js API, which uses the service role and verifies
-- the token itself (see src/lib/im-chat/server-store.ts). These
-- policies are therefore a defence-in-depth layer in case we open the
-- tables to PostgREST later; they must stay deny-by-default.
--
-- If/when we expose PostgREST, the gateway would:
--   set_config('request.jwt.claim.im_guest_token_sha256', '<hex>', true)
-- and the policies below would admit matching rows only.
-- ---------------------------------------------------------------------

create or replace function im_chat_current_guest_sha256() returns text
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.im_guest_token_sha256', true), '')
$$;

-- ---- im_chat_conversation RLS ---------------------------------------
drop policy if exists im_chat_conversation_guest_select on im_chat_conversation;
create policy im_chat_conversation_guest_select
  on im_chat_conversation
  for select
  to anon, authenticated
  using (
    guest_token_sha256 is not null
    and guest_token_sha256 = im_chat_current_guest_sha256()
  );

-- Anon/authenticated users cannot insert directly — the API route
-- creates conversations using the service role. No INSERT policy
-- means no INSERT.

-- No UPDATE policy for anon/authenticated. HQ updates go through the
-- service role.

-- ---- im_chat_message RLS --------------------------------------------
drop policy if exists im_chat_message_guest_select on im_chat_message;
create policy im_chat_message_guest_select
  on im_chat_message
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from im_chat_conversation c
      where c.id = im_chat_message.conversation_id
        and c.guest_token_sha256 = im_chat_current_guest_sha256()
    )
  );

-- No INSERT/UPDATE/DELETE policies for anon — service role bypasses RLS.

-- ---- im_listing_routing_override RLS --------------------------------
-- Readable by anon for admission / UI decisions on the listing page.
drop policy if exists im_listing_routing_override_public_read on im_listing_routing_override;
create policy im_listing_routing_override_public_read
  on im_listing_routing_override
  for select
  to anon, authenticated
  using (true);
-- Mutations are service role only.

-- ---- im_factory_routing RLS -----------------------------------------
drop policy if exists im_factory_routing_public_read on im_factory_routing;
create policy im_factory_routing_public_read
  on im_factory_routing
  for select
  to anon, authenticated
  using (true);
-- Mutations are service role only.

-- ---- im_factory_routing_audit RLS -----------------------------------
-- Not readable by anon. Service role only.
-- (No SELECT policy means SELECT is denied for anon/authenticated.)

-- ======================================================================
-- Forward-compatibility notes
-- ======================================================================
--  * When the real swap happens, the adapter in server-store.ts should
--    switch to writing to im_chat_conversation / im_chat_message and
--    computing guest_token_sha256 = encode(digest(token, 'sha256'), 'hex').
--  * The JSON stores remain the dev source of truth until the swap is
--    scheduled — DO NOT dual-write before cutover.
--  * Rate limiting swap: InMemoryRateLimitStore → Upstash/Redis. Not in
--    this migration.
-- ======================================================================
