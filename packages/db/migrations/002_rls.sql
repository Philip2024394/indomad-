-- ======================================================================
-- IndoniseaMade — Phase 1 RLS policies
--
-- STATUS: LOCAL FILE ONLY. Nothing applied to any database.
--
-- Principle: deny by default, allow narrowly.
--   - Buyer rows: readable only by the buyer that owns them.
--   - Staff rows: readable/writable only by staff with appropriate role.
--   - `commercial_config`: FOUNDER-only writes; staff may read.
--   - `audit_log`: insert-only via trigger; readable by Founder + Country Lead.
-- ======================================================================

set search_path to imade, public;

-- Helper: current user id (Supabase conventionally stores in auth.uid()).
-- Fallback to app.user_id setting for non-Supabase local use.
create or replace function imade.current_user_id() returns uuid
language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), '')::uuid,
    nullif(current_setting('app.user_id', true), '')::uuid
  )
$$;

create or replace function imade.current_user_has_role(r staff_role) returns boolean
language sql stable as $$
  select exists (
    select 1 from imade.user_role ur
    where ur.user_id = imade.current_user_id() and ur.role = r
  )
$$;

create or replace function imade.current_user_is_staff() returns boolean
language sql stable as $$
  select exists (
    select 1 from imade.user_account ua
    where ua.id = imade.current_user_id() and ua.is_staff = true
  )
$$;

-- Enable RLS on every table.
alter table user_account enable row level security;
alter table user_profile enable row level security;
alter table user_role enable row level security;
alter table user_session enable row level security;
alter table mfa_factor enable row level security;
alter table country_code enable row level security;
alter table taxonomy_category enable row level security;
alter table commercial_config enable row level security;
alter table buyer_enquiry enable row level security;
alter table enquiry_item enable row level security;
alter table enquiry_attachment enable row level security;
alter table free_research_task enable row level security;
alter table free_research_source enable row level security;
alter table supplier enable row level security;
alter table supplier_contact enable row level security;
alter table supplier_classification enable row level security;
alter table supplier_evidence enable row level security;
alter table supplier_introduction enable row level security;
alter table introduction_consent enable row level security;
alter table paid_report enable row level security;
alter table report_section enable row level security;
alter table report_coverage enable row level security;
alter table fee_invoice enable row level security;
alter table fee_transaction enable row level security;
alter table service_recovery_credit enable row level security;
alter table capacity_envelope enable row level security;
alter table sla_config_snapshot enable row level security;
alter table audit_log enable row level security;
alter table system_notification enable row level security;

-- ----------------------------------------------------------------------
-- Reference data readable by any authenticated user.
-- ----------------------------------------------------------------------
create policy country_read_all on country_code for select using (true);
create policy taxonomy_read_enabled on taxonomy_category for select using (enabled or imade.current_user_is_staff());

-- ----------------------------------------------------------------------
-- commercial_config — Founder-only writes; staff read.
-- ----------------------------------------------------------------------
create policy config_read_staff on commercial_config for select using (imade.current_user_is_staff());
create policy config_write_founder on commercial_config for all
  using (imade.current_user_has_role('FOUNDER'))
  with check (imade.current_user_has_role('FOUNDER'));

-- ----------------------------------------------------------------------
-- Buyer-owned rows.
-- ----------------------------------------------------------------------
create policy buyer_enquiry_owner_rw on buyer_enquiry
  for all
  using (buyer_user_id = imade.current_user_id() or imade.current_user_is_staff())
  with check (buyer_user_id = imade.current_user_id() or imade.current_user_is_staff());

create policy enquiry_item_via_enquiry on enquiry_item
  for all
  using (
    exists (select 1 from buyer_enquiry be where be.id = enquiry_id and (be.buyer_user_id = imade.current_user_id() or imade.current_user_is_staff()))
  )
  with check (
    exists (select 1 from buyer_enquiry be where be.id = enquiry_id and (be.buyer_user_id = imade.current_user_id() or imade.current_user_is_staff()))
  );

create policy enquiry_attachment_via_enquiry on enquiry_attachment
  for all
  using (
    exists (select 1 from buyer_enquiry be where be.id = enquiry_id and (be.buyer_user_id = imade.current_user_id() or imade.current_user_is_staff()))
  );

-- ----------------------------------------------------------------------
-- Staff-owned research + supplier + report tables.
-- ----------------------------------------------------------------------
create policy staff_free_research_task_rw on free_research_task
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());
create policy staff_free_research_source_rw on free_research_source
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());
create policy staff_supplier_rw on supplier
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());
create policy staff_supplier_classification_rw on supplier_classification
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());
create policy staff_supplier_evidence_rw on supplier_evidence
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());
create policy staff_paid_report_rw on paid_report
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());
create policy staff_report_section_rw on report_section
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());
create policy staff_report_coverage_rw on report_coverage
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());

-- Supplier contact: staff-only until consent-gated release wires a different path.
create policy staff_supplier_contact_rw on supplier_contact
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());

-- Introductions: buyer may read their own; staff may read all.
create policy intro_buyer_read on supplier_introduction
  for select using (buyer_user_id = imade.current_user_id() or imade.current_user_is_staff());
create policy intro_staff_write on supplier_introduction
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());
create policy intro_consent_buyer on introduction_consent
  for all
  using (buyer_user_id = imade.current_user_id() or imade.current_user_is_staff())
  with check (buyer_user_id = imade.current_user_id() or imade.current_user_is_staff());

-- Fee invoices + transactions: buyer may read their own; finance/Founder write.
create policy fee_invoice_buyer_read on fee_invoice
  for select using (
    exists (
      select 1 from supplier_introduction si
      where si.id = introduction_id and si.buyer_user_id = imade.current_user_id()
    ) or imade.current_user_is_staff()
  );
create policy fee_invoice_finance_write on fee_invoice
  for all using (imade.current_user_has_role('FINANCE') or imade.current_user_has_role('FOUNDER'))
  with check (imade.current_user_has_role('FINANCE') or imade.current_user_has_role('FOUNDER'));

create policy fee_tx_finance on fee_transaction
  for all using (imade.current_user_has_role('FINANCE') or imade.current_user_has_role('FOUNDER'))
  with check (imade.current_user_has_role('FINANCE') or imade.current_user_has_role('FOUNDER'));

-- Credits: buyer may read their own.
create policy credit_buyer_read on service_recovery_credit
  for select using (buyer_user_id = imade.current_user_id() or imade.current_user_is_staff());
create policy credit_staff_write on service_recovery_credit
  for all using (imade.current_user_has_role('FINANCE') or imade.current_user_has_role('FOUNDER'))
  with check (imade.current_user_has_role('FINANCE') or imade.current_user_has_role('FOUNDER'));

-- Capacity + SLA snapshots.
create policy capacity_founder_write on capacity_envelope
  for all using (imade.current_user_has_role('FOUNDER') or imade.current_user_has_role('COUNTRY_LEAD'))
  with check (imade.current_user_has_role('FOUNDER') or imade.current_user_has_role('COUNTRY_LEAD'));
create policy capacity_staff_read on capacity_envelope for select using (imade.current_user_is_staff());

create policy sla_snapshot_staff on sla_config_snapshot
  for all using (imade.current_user_is_staff()) with check (imade.current_user_is_staff());

-- Audit log: insert-only from triggers; read by Founder + Country Lead.
create policy audit_read_leadership on audit_log
  for select using (imade.current_user_has_role('FOUNDER') or imade.current_user_has_role('COUNTRY_LEAD'));
-- No insert policy at user level — writes go through SECURITY DEFINER trigger.

-- User-owned auth bits.
create policy user_self_read on user_account
  for select using (id = imade.current_user_id() or imade.current_user_is_staff());
create policy user_profile_self on user_profile
  for all
  using (user_id = imade.current_user_id() or imade.current_user_is_staff())
  with check (user_id = imade.current_user_id() or imade.current_user_is_staff());
create policy user_session_self on user_session
  for all using (user_id = imade.current_user_id() or imade.current_user_is_staff());
create policy mfa_factor_self on mfa_factor
  for all using (user_id = imade.current_user_id() or imade.current_user_is_staff());
create policy user_role_leadership on user_role
  for all using (imade.current_user_has_role('FOUNDER'))
  with check (imade.current_user_has_role('FOUNDER'));

-- Notifications.
create policy notif_self on system_notification
  for all
  using (recipient_user_id = imade.current_user_id() or imade.current_user_is_staff())
  with check (recipient_user_id = imade.current_user_id() or imade.current_user_is_staff());
