/**
 * Domain schemas for IndoniseaMade Phase 1.
 *
 * Zod + TypeScript. No runtime dependencies on a database, network or process
 * state. Everything is validated at the boundary; nothing here is wired to a
 * real API or data store in this foundation.
 */

import { z } from 'zod';

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

export const EmailSchema = z.string().email().max(320);
export const IsoCountrySchema = z.string().length(2).regex(/^[A-Z]{2}$/);
export const PositiveIntSchema = z.number().int().positive();
export const MoneyPenceSchema = z.number().int().nonnegative();

// ---------------------------------------------------------------------------
// Pipelines & tiers
// ---------------------------------------------------------------------------

export const PipelineTypeSchema = z.enum(['FREE_HQ', 'PAID_STANDARD', 'PAID_BESPOKE']);
export type PipelineType = z.infer<typeof PipelineTypeSchema>;

export const FreeHqStateSchema = z.enum([
  'RECEIVED',
  'AWAITING_REVIEW',
  'ASSIGNED',
  'RESEARCHING',
  'AWAITING_APPROVAL',
  'READY_TO_SEND',
  'SENT',
  'ON_HOLD',
  'DECLINED',
  'WITHDRAWN',
]);
export type FreeHqState = z.infer<typeof FreeHqStateSchema>;

// ---------------------------------------------------------------------------
// Buyer enquiry (unified intake)
// ---------------------------------------------------------------------------

export const BuyerEnquirySchema = z.object({
  id: z.string().uuid(),
  pipelineType: PipelineTypeSchema,
  buyerEmail: EmailSchema,
  buyerName: z.string().min(1).max(200),
  buyerCompany: z.string().max(200).optional(),
  buyerCountry: IsoCountrySchema,
  summary: z.string().min(20).max(5000),
  productCount: PositiveIntSchema.max(10),
  consentAcknowledged: z.boolean(),
  termsVersionAcknowledged: z.string(),
  createdAt: z.string().datetime(),
});
export type BuyerEnquiry = z.infer<typeof BuyerEnquirySchema>;

// ---------------------------------------------------------------------------
// Free HQ research task
// ---------------------------------------------------------------------------

export const FreeResearchTaskSchema = z.object({
  id: z.string().uuid(),
  enquiryId: z.string().uuid(),
  state: FreeHqStateSchema,
  assignedResearcherId: z.string().uuid().nullable(),
  slaBusinessDays: PositiveIntSchema,
  envelopeWeekId: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type FreeResearchTask = z.infer<typeof FreeResearchTaskSchema>;

// ---------------------------------------------------------------------------
// §9.C compulsory 10-field supplier classification
// ---------------------------------------------------------------------------

export const SupplierTypeSchema = z.enum([
  'MANUFACTURER',
  'WORKSHOP',
  'TRADER',
  'DISTRIBUTOR',
  'AGENT',
  'MARKETPLACE_SELLER',
]);

export const SupplierClassificationSchema = z.object({
  // 1
  businessIdentity: z.string().min(1).max(200),
  // 2
  supplierType: SupplierTypeSchema,
  // 3
  manufacturingCapability: z.string().min(1).max(1000),
  // 4
  moq: z.number().int().nonnegative(),
  // 5
  unitPriceIdr: MoneyPenceSchema, // Stored in minor units (rupiah has no minor; kept int)
  // 6
  leadTimeDays: PositiveIntSchema,
  // 7
  exportExperience: z.string().min(1).max(1000),
  // 8
  exportReadiness: z.enum(['NIB_ONLY', 'NIB_PLUS_PRACTICE', 'ESTABLISHED_EXPORTER']),
  // 9
  responseStatus: z.enum(['CONTACTED', 'RESPONDED', 'DECLINED', 'UNREACHABLE']),
  // 10
  responseDate: z.string().datetime().nullable(),
});
export type SupplierClassification = z.infer<typeof SupplierClassificationSchema>;

/** All ten §9.C fields must be non-empty for a paid report to publish. */
export function isClassificationComplete(c: SupplierClassification): boolean {
  return Boolean(
    c.businessIdentity &&
      c.supplierType &&
      c.manufacturingCapability &&
      c.moq >= 0 &&
      c.unitPriceIdr >= 0 &&
      c.leadTimeDays > 0 &&
      c.exportExperience &&
      c.exportReadiness &&
      c.responseStatus &&
      c.responseDate,
  );
}

// ---------------------------------------------------------------------------
// Fee invoice (Free-tier proceed case only)
// ---------------------------------------------------------------------------

export const FeeInvoiceSchema = z.object({
  id: z.string().uuid(),
  introductionId: z.string().uuid(),
  agreedProductPricePence: MoneyPenceSchema,
  feePercent: z.number().min(0).max(100),
  feeAmountPence: MoneyPenceSchema,
  currency: z.literal('GBP'),
  status: z.enum(['PENDING', 'SENT', 'PAID', 'VOID', 'DISPUTED']),
  issuedAt: z.string().datetime(),
  paidAt: z.string().datetime().nullable(),
  feeTermsVersion: z.string(),
});
export type FeeInvoice = z.infer<typeof FeeInvoiceSchema>;

/**
 * Compute the fee amount in pence. Guarded so Standard/Bespoke tiers
 * can NEVER have a non-zero fee computed by accident.
 */
export function computeFreeTierFeePence(args: {
  pipelineType: PipelineType;
  agreedProductPricePence: number;
  feePercent: number;
}): number {
  if (args.pipelineType !== 'FREE_HQ') return 0;
  if (!Number.isFinite(args.agreedProductPricePence) || args.agreedProductPricePence < 0) return 0;
  if (!Number.isFinite(args.feePercent) || args.feePercent < 0 || args.feePercent > 100) return 0;
  return Math.round((args.agreedProductPricePence * args.feePercent) / 100);
}

// ---------------------------------------------------------------------------
// Service recovery credit (replaces refunds)
// ---------------------------------------------------------------------------

export const ServiceRecoveryCreditSchema = z.object({
  id: z.string().uuid(),
  buyerId: z.string().uuid(),
  amountPence: MoneyPenceSchema,
  reason: z.enum(['SLA_MISS', 'ZERO_FABRICATION_BREACH', 'OPERATIONAL_FAILURE']),
  expiresAt: z.string().datetime(),
  consumed: z.boolean(),
  createdAt: z.string().datetime(),
});
export type ServiceRecoveryCredit = z.infer<typeof ServiceRecoveryCreditSchema>;
