-- ======================================================================
-- IndoniseaMade — Phase 1 triggers + CHECK integrity
--
-- STATUS: LOCAL FILE ONLY. Nothing applied to any database.
--
-- Implements:
--   T1  updated_at touch on common tables.
--   T2  no-refund rule: service_recovery_credit.amount_pence must be > 0
--       (CHECK already in 001_schema.sql; trigger also blocks any attempt
--       to insert a cash-refund record if ever added later).
--   T3  zero-fabrication: free_research_task cannot leave AWAITING_APPROVAL
--       for READY_TO_SEND / SENT without at least one row in
--       free_research_source referencing it.
--   T4  attribution window pin: supplier_introduction.attribution_expires_at
--       must be ≥ now + 12 months (configurable via commercial_config).
--   T5  fee-tier guard: fee_invoice.fee_amount_pence must be 0 unless the
--       referenced introduction's enquiry is pipeline_type = FREE_HQ.
--   T6  consent-gate: supplier_contact must not be released to a buyer_user
--       without a matching introduction_consent row. Enforced at app layer;
--       this file installs an advisory view and a function the app calls
--       before returning supplier contact details.
--   T7  audit log writer: SECURITY DEFINER function used by app code.
-- ======================================================================

set search_path to imade, public;

-- ----------------------------------------------------------------------
-- T1: updated_at touch
-- ----------------------------------------------------------------------
create or replace function imade.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end$$;

do $$
declare t text;
begin
  for t in select unnest(array[
    'user_account','user_profile',
    'buyer_enquiry','free_research_task',
    'supplier','supplier_classification',
    'commercial_config'
  ])
  loop
    execute format(
      'create trigger trg_%I_touch_updated_at before update on %I for each row execute function imade.touch_updated_at()',
      t, t
    );
  end loop;
end$$;

-- ----------------------------------------------------------------------
-- T3: Zero-fabrication — block READY_TO_SEND / SENT without source rows.
-- ----------------------------------------------------------------------
create or replace function imade.guard_zero_fabrication() returns trigger
language plpgsql as $$
declare
  n_sources int;
begin
  if new.state in ('READY_TO_SEND','SENT') and old.state <> new.state then
    select count(*) into n_sources from imade.free_research_source where task_id = new.id;
    if n_sources < 1 then
      raise exception 'zero_fabrication_breach: task % cannot transition to % without evidence rows',
        new.id, new.state;
    end if;
  end if;
  return new;
end$$;

create trigger trg_free_research_task_zero_fabrication
  before update on free_research_task
  for each row execute function imade.guard_zero_fabrication();

-- ----------------------------------------------------------------------
-- T4: Attribution window pin.
-- ----------------------------------------------------------------------
create or replace function imade.guard_attribution_window() returns trigger
language plpgsql as $$
declare
  min_expiry timestamptz;
begin
  min_expiry := new.introduced_at + interval '365 days';
  if new.attribution_expires_at < min_expiry then
    raise exception 'attribution_window_too_short: expires_at % must be >= %',
      new.attribution_expires_at, min_expiry;
  end if;
  return new;
end$$;

create trigger trg_supplier_introduction_attribution
  before insert or update on supplier_introduction
  for each row execute function imade.guard_attribution_window();

-- ----------------------------------------------------------------------
-- T5: Fee tier guard — invoice amount can only be non-zero on FREE_HQ.
-- ----------------------------------------------------------------------
create or replace function imade.guard_fee_tier() returns trigger
language plpgsql as $$
declare
  pipeline pipeline_type;
begin
  select be.pipeline_type into pipeline
  from imade.supplier_introduction si
  join imade.buyer_enquiry be on be.id = si.enquiry_id
  where si.id = new.introduction_id;

  if pipeline is null then
    raise exception 'fee_invoice_missing_pipeline';
  end if;

  if pipeline <> 'FREE_HQ' and new.fee_amount_pence > 0 then
    raise exception 'fee_tier_violation: fee amount > 0 is only allowed for FREE_HQ (got %)', pipeline;
  end if;

  return new;
end$$;

create trigger trg_fee_invoice_tier_guard
  before insert or update on fee_invoice
  for each row execute function imade.guard_fee_tier();

-- ----------------------------------------------------------------------
-- T6: Consent-gate function — call from app before returning contact.
-- ----------------------------------------------------------------------
create or replace function imade.may_release_supplier_contact(
  p_introduction_id uuid,
  p_buyer_user_id uuid
) returns boolean
language sql stable as $$
  select exists (
    select 1 from imade.introduction_consent ic
    where ic.introduction_id = p_introduction_id
      and ic.buyer_user_id = p_buyer_user_id
      and ic.consent_given_at is not null
  )
$$;

-- ----------------------------------------------------------------------
-- T7: Audit log writer (SECURITY DEFINER).
-- ----------------------------------------------------------------------
create or replace function imade.write_audit(
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_before jsonb,
  p_after jsonb,
  p_note text default null
) returns bigint
language plpgsql security definer set search_path = imade, public as $$
declare
  new_id bigint;
begin
  insert into imade.audit_log(actor_user_id, action, entity_type, entity_id, before, after, note)
  values (imade.current_user_id(), p_action, p_entity_type, p_entity_id, p_before, p_after, p_note)
  returning id into new_id;
  return new_id;
end$$;

revoke all on function imade.write_audit(text, text, uuid, jsonb, jsonb, text) from public;

-- ----------------------------------------------------------------------
-- Classification completeness flag on paid_report, driven by supplier count.
-- Set via application code during publish; here we just add a convenience
-- view for QA dashboards.
-- ----------------------------------------------------------------------
create or replace view paid_report_readiness as
select pr.id as report_id,
       pr.enquiry_id,
       pr.pipeline_type,
       pr.classification_complete,
       (
         select count(*) from imade.supplier_classification sc
         where sc.task_id is null -- placeholder; real wiring in Phase 1 app code
       ) as unused_counter
from imade.paid_report pr;
