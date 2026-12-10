/**
 * Commercial configuration keys and default placeholders.
 *
 * STATUS: BETA — every value here is an UNSIGNED PLACEHOLDER until the Founder
 * sign-off register in indoniseamade-build-readiness.md §I is completed and
 * counsel review per §14 of indoniseamade-v1.3-revision.md is cleared.
 *
 * Downstream code must NOT hardcode these values. Read them through
 * `getCommercialConfig(key)` so the production DB-backed `commercial_config`
 * table (Founder-only RLS) can override them later without a code change.
 */

import { z } from 'zod';

export const CONFIG_STATUS_BETA = 'BETA_PLACEHOLDER_UNSIGNED' as const;

/**
 * Full key registry — the database `commercial_config` table will have one
 * row per key with its current value, version and Founder-sign-off reference.
 * Keys here are the single source of truth for key *names*.
 */
export const CONFIG_KEYS = {
  // Fees
  FREE_TIER_SUCCESS_FEE_PCT: 'free_tier_success_fee_pct',
  FREE_TIER_FEE_BASIS: 'free_tier_fee_basis',
  FREE_TIER_ATTRIBUTION_WINDOW_MONTHS: 'free_tier_attribution_window_months',

  // Tier structure
  STANDARD_PRICE_1_PRODUCT_GBP: 'standard_price_1_product_gbp',
  STANDARD_PRICE_2_RELATED_GBP: 'standard_price_2_related_gbp',
  STANDARD_PRICE_3_RELATED_GBP: 'standard_price_3_related_gbp',
  BESPOKE_FLOOR_GBP: 'bespoke_floor_gbp',
  BESPOKE_RESEARCHER_HOUR_LOW_GBP: 'bespoke_researcher_hour_low_gbp',
  BESPOKE_RESEARCHER_HOUR_HIGH_GBP: 'bespoke_researcher_hour_high_gbp',

  // SLAs
  FREE_TIER_SLA_BUSINESS_DAYS: 'free_tier_sla_business_days',
  STANDARD_SLA_BUSINESS_DAYS: 'standard_sla_business_days',
  BESPOKE_QUOTE_SLA_BUSINESS_DAYS: 'bespoke_quote_sla_business_days',

  // Service recovery
  SERVICE_RECOVERY_CREDIT_EXPIRY_MONTHS: 'service_recovery_credit_expiry_months',
  DUNNING_FIRST_REMINDER_DAYS: 'dunning_first_reminder_days',
  DUNNING_FINAL_REMINDER_DAYS: 'dunning_final_reminder_days',

  // Capacity
  WEEKLY_FREE_ENVELOPE_DEFAULT: 'weekly_free_envelope_default',
  DAILY_STANDARD_ENVELOPE_DEFAULT: 'daily_standard_envelope_default',

  // Availability
  ENABLED_BUYER_COUNTRIES: 'enabled_buyer_countries',
  ENABLED_CATEGORIES: 'enabled_categories',
  SUPPLIER_SELF_REGISTRATION_ENABLED: 'supplier_self_registration_enabled',
  AI_RESEARCH_AID_ENABLED: 'ai_research_aid_enabled',

  // Payments (keys only — no live provider wired here)
  FEE_PAYMENT_PROVIDER_UK: 'fee_payment_provider_uk',
  FEE_PAYMENT_PROVIDER_INTL: 'fee_payment_provider_intl',

  // Attachments
  ATTACHMENT_MAX_MB: 'attachment_max_mb',
  ATTACHMENT_MAX_COUNT: 'attachment_max_count',

  // Governance versions
  TAXONOMY_VERSION: 'taxonomy_version',
  CONSENT_PANEL_VERSION: 'consent_panel_version',
  TERMS_VERSION: 'terms_version',
  FEE_TERMS_VERSION: 'fee_terms_version',
} as const;

export type ConfigKey = (typeof CONFIG_KEYS)[keyof typeof CONFIG_KEYS];

const ConfigValueSchema = z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]);
export type ConfigValue = z.infer<typeof ConfigValueSchema>;

export interface ConfigEntry<V extends ConfigValue = ConfigValue> {
  key: ConfigKey;
  value: V;
  status: typeof CONFIG_STATUS_BETA;
  requiresFounderSignOff: boolean;
  requiresLegalReview: boolean;
  note: string;
}

/**
 * Default values. Every row is marked BETA_PLACEHOLDER_UNSIGNED and most
 * require Founder sign-off and/or legal review. Downstream code MUST NOT
 * ship any of these to a real customer-facing surface without the §I process.
 */
export const DEFAULT_CONFIG: Readonly<Record<ConfigKey, ConfigEntry>> = {
  [CONFIG_KEYS.FREE_TIER_SUCCESS_FEE_PCT]: {
    key: CONFIG_KEYS.FREE_TIER_SUCCESS_FEE_PCT,
    value: 15,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Applies on-top of agreed product price only when buyer proceeds. Never applied to Standard/Bespoke.',
  },
  [CONFIG_KEYS.FREE_TIER_FEE_BASIS]: {
    key: CONFIG_KEYS.FREE_TIER_FEE_BASIS,
    value: 'agreed_product_price_excl_freight_insurance_duties_taxes',
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: '§43.D item 1 — verification mechanism when buyer pays supplier directly is still open.',
  },
  [CONFIG_KEYS.FREE_TIER_ATTRIBUTION_WINDOW_MONTHS]: {
    key: CONFIG_KEYS.FREE_TIER_ATTRIBUTION_WINDOW_MONTHS,
    value: 12,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: '§43.D item 3 — overlapping-window / repeat-enquiry edge cases unresolved.',
  },
  [CONFIG_KEYS.STANDARD_PRICE_1_PRODUCT_GBP]: {
    key: CONFIG_KEYS.STANDARD_PRICE_1_PRODUCT_GBP,
    value: 120,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'No success fee for Standard.',
  },
  [CONFIG_KEYS.STANDARD_PRICE_2_RELATED_GBP]: {
    key: CONFIG_KEYS.STANDARD_PRICE_2_RELATED_GBP,
    value: 180,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: '"Related" per §5.C.9 same main industry + category or adjacent + same cluster.',
  },
  [CONFIG_KEYS.STANDARD_PRICE_3_RELATED_GBP]: {
    key: CONFIG_KEYS.STANDARD_PRICE_3_RELATED_GBP,
    value: 250,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Unrelated or 4+ products always route to Bespoke.',
  },
  [CONFIG_KEYS.BESPOKE_FLOOR_GBP]: {
    key: CONFIG_KEYS.BESPOKE_FLOOR_GBP,
    value: 400,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Quoted within 1 business day.',
  },
  [CONFIG_KEYS.BESPOKE_RESEARCHER_HOUR_LOW_GBP]: {
    key: CONFIG_KEYS.BESPOKE_RESEARCHER_HOUR_LOW_GBP,
    value: 60,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Standard researcher hourly.',
  },
  [CONFIG_KEYS.BESPOKE_RESEARCHER_HOUR_HIGH_GBP]: {
    key: CONFIG_KEYS.BESPOKE_RESEARCHER_HOUR_HIGH_GBP,
    value: 90,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Senior researcher hourly.',
  },
  [CONFIG_KEYS.FREE_TIER_SLA_BUSINESS_DAYS]: {
    key: CONFIG_KEYS.FREE_TIER_SLA_BUSINESS_DAYS,
    value: 2,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Configurable per §39.',
  },
  [CONFIG_KEYS.STANDARD_SLA_BUSINESS_DAYS]: {
    key: CONFIG_KEYS.STANDARD_SLA_BUSINESS_DAYS,
    value: 3,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: '2-3 business days range; 3 chosen as safe upper bound default.',
  },
  [CONFIG_KEYS.BESPOKE_QUOTE_SLA_BUSINESS_DAYS]: {
    key: CONFIG_KEYS.BESPOKE_QUOTE_SLA_BUSINESS_DAYS,
    value: 1,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Quote within 1 business day; delivery depends on scope.',
  },
  [CONFIG_KEYS.SERVICE_RECOVERY_CREDIT_EXPIRY_MONTHS]: {
    key: CONFIG_KEYS.SERVICE_RECOVERY_CREDIT_EXPIRY_MONTHS,
    value: 12,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Credits only — no cash refunds per §6.E. DB CHECK enforces.',
  },
  [CONFIG_KEYS.DUNNING_FIRST_REMINDER_DAYS]: {
    key: CONFIG_KEYS.DUNNING_FIRST_REMINDER_DAYS,
    value: 7,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Fee invoice follow-up for Free-tier proceed cases.',
  },
  [CONFIG_KEYS.DUNNING_FINAL_REMINDER_DAYS]: {
    key: CONFIG_KEYS.DUNNING_FINAL_REMINDER_DAYS,
    value: 21,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Collection escalation path still to be defined with counsel.',
  },
  [CONFIG_KEYS.WEEKLY_FREE_ENVELOPE_DEFAULT]: {
    key: CONFIG_KEYS.WEEKLY_FREE_ENVELOPE_DEFAULT,
    value: 40,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Founder sets weekly, Country Lead adjusts daily within envelope.',
  },
  [CONFIG_KEYS.DAILY_STANDARD_ENVELOPE_DEFAULT]: {
    key: CONFIG_KEYS.DAILY_STANDARD_ENVELOPE_DEFAULT,
    value: 6,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Daily cap on Standard intake before overflow queue.',
  },
  [CONFIG_KEYS.ENABLED_BUYER_COUNTRIES]: {
    key: CONFIG_KEYS.ENABLED_BUYER_COUNTRIES,
    value: ['GB'],
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'UK-only at launch per §14 legal review. Expansion requires counsel per-jurisdiction.',
  },
  [CONFIG_KEYS.ENABLED_CATEGORIES]: {
    key: CONFIG_KEYS.ENABLED_CATEGORIES,
    value: [],
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Empty by default — taxonomy populated via taxonomy table seeding; no public listing until signed.',
  },
  [CONFIG_KEYS.SUPPLIER_SELF_REGISTRATION_ENABLED]: {
    key: CONFIG_KEYS.SUPPLIER_SELF_REGISTRATION_ENABLED,
    value: false,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Suppliers added only by HQ until self-registration flow and verification signed off.',
  },
  [CONFIG_KEYS.AI_RESEARCH_AID_ENABLED]: {
    key: CONFIG_KEYS.AI_RESEARCH_AID_ENABLED,
    value: false,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'AI as aid only; ZDR mandatory before enabling. Zero-fabrication rule still enforced server-side.',
  },
  [CONFIG_KEYS.FEE_PAYMENT_PROVIDER_UK]: {
    key: CONFIG_KEYS.FEE_PAYMENT_PROVIDER_UK,
    value: 'stripe',
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Key only — no live Stripe credentials present or wired.',
  },
  [CONFIG_KEYS.FEE_PAYMENT_PROVIDER_INTL]: {
    key: CONFIG_KEYS.FEE_PAYMENT_PROVIDER_INTL,
    value: 'wise',
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Key only — no live Wise credentials present or wired.',
  },
  [CONFIG_KEYS.ATTACHMENT_MAX_MB]: {
    key: CONFIG_KEYS.ATTACHMENT_MAX_MB,
    value: 20,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Enforced in upload worker (not yet implemented).',
  },
  [CONFIG_KEYS.ATTACHMENT_MAX_COUNT]: {
    key: CONFIG_KEYS.ATTACHMENT_MAX_COUNT,
    value: 10,
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Per enquiry.',
  },
  [CONFIG_KEYS.TAXONOMY_VERSION]: {
    key: CONFIG_KEYS.TAXONOMY_VERSION,
    value: 'v0.1-draft',
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: false,
    note: 'Pinned at snapshot time; never silently mutated.',
  },
  [CONFIG_KEYS.CONSENT_PANEL_VERSION]: {
    key: CONFIG_KEYS.CONSENT_PANEL_VERSION,
    value: 'v0.1-draft',
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: '§6.F consent copy requires counsel sign-off.',
  },
  [CONFIG_KEYS.TERMS_VERSION]: {
    key: CONFIG_KEYS.TERMS_VERSION,
    value: 'v0.1-draft',
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: 'Not drafted yet. Legal review item.',
  },
  [CONFIG_KEYS.FEE_TERMS_VERSION]: {
    key: CONFIG_KEYS.FEE_TERMS_VERSION,
    value: 'v0.1-draft',
    status: CONFIG_STATUS_BETA,
    requiresFounderSignOff: true,
    requiresLegalReview: true,
    note: '15% success-fee terms pinned at introduction time per §6.D.',
  },
};

/**
 * Read a config value by key. Later this will fall back to the `commercial_config`
 * table; for the local foundation it returns the BETA default and throws if the key
 * is unknown.
 */
export function getCommercialConfig<K extends ConfigKey>(key: K): ConfigEntry {
  const entry = DEFAULT_CONFIG[key];
  if (!entry) throw new Error(`Unknown commercial config key: ${key}`);
  return entry;
}

/**
 * Build-time check that every key is covered. If you add a key to CONFIG_KEYS and
 * forget to supply a default, this fails typecheck.
 */
const _exhaustive: Record<ConfigKey, ConfigEntry> = DEFAULT_CONFIG;
void _exhaustive;
