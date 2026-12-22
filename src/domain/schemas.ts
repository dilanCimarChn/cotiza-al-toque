/**
 * Data model, validated with Zod. Money is always an integer number of
 * centavos of bolivianos (Bs). The AI never writes any of these money fields.
 */
import { z } from "zod";
import { UNITS } from "./units";
import { ACTORS, QUOTE_STATUSES } from "./quote-status";

export const CURRENCY = "BOB" as const;

/** Integer centavos, never negative. 1 Bs = 100 centavos. */
export const CentsSchema = z.number().int().nonnegative().max(1_000_000_000_00);
export type Cents = z.infer<typeof CentsSchema>;

/** E.164 digits without "+", as WhatsApp delivers them (e.g. 59170000001). */
export const PhoneSchema = z.string().regex(/^[1-9]\d{7,14}$/, "Teléfono en formato internacional, solo dígitos");

/** Code that links a customer to a provider through the wa.me link, e.g. CARP01. */
export const ProviderCodeSchema = z
  .string()
  .regex(/^[A-Z0-9]{4,10}$/, "El código usa de 4 a 10 letras mayúsculas o números");

export const IdSchema = z.string().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);
export const IsoDateSchema = z.iso.datetime();
export const UnitSchema = z.enum(UNITS);
export const QuoteStatusSchema = z.enum(QUOTE_STATUSES);

/** Quantities allow up to 3 decimals (e.g. 2.375 m2) and are converted to integer milli-units for math. */
export const QuantitySchema = z
  .number()
  .positive()
  .max(1_000_000)
  .refine((n) => Number.isInteger(Math.round(n * 1000)) && Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6, {
    message: "Máximo 3 decimales",
  });

const shortText = (max: number) => z.string().trim().min(1).max(max);

// ---------------------------------------------------------------- Provider

export const ProviderSchema = z.object({
  id: IdSchema,
  /** Cognito user `sub` that owns this business. */
  ownerSub: z.string().min(1).max(128),
  code: ProviderCodeSchema,
  businessName: shortText(120),
  /** Free-form trade, e.g. "Carpintería". No code depends on it. */
  trade: shortText(60),
  /** Provider's own WhatsApp number: receives drafts for review. */
  whatsappPhone: PhoneSchema,
  city: shortText(60).optional(),
  /** S3 object key of the logo (private bucket). */
  logoKey: z.string().max(256).optional(),
  hourlyRateCents: CentsSchema,
  /** Default hours when the job description gives no hint. */
  defaultEstimatedHours: z.number().nonnegative().max(1000),
  visitFeeCents: CentsSchema,
  validityDays: z.number().int().min(1).max(90),
  depositPercent: z.literal(50),
  terms: z.array(shortText(300)).max(15),
  currency: z.literal(CURRENCY),
  createdAt: IsoDateSchema,
  updatedAt: IsoDateSchema,
});
export type Provider = z.infer<typeof ProviderSchema>;

// ---------------------------------------------------------------- Catalog

export const CATALOG_KINDS = ["material", "service"] as const;

export const CatalogItemSchema = z.object({
  id: IdSchema,
  providerId: IdSchema,
  kind: z.enum(CATALOG_KINDS),
  name: shortText(120),
  unit: UnitSchema,
  priceCents: CentsSchema,
  /** Other names customers use ("melamina", "aglomerado"), to help matching. */
  aliases: z.array(shortText(60)).max(20),
  active: z.boolean(),
  updatedAt: IsoDateSchema,
});
export type CatalogItem = z.infer<typeof CatalogItemSchema>;

// ---------------------------------------------------------------- Quote

export const LINE_KINDS = ["material", "labor", "visit", "other"] as const;

export const QuoteLineSchema = z.object({
  id: IdSchema,
  kind: z.enum(LINE_KINDS),
  description: shortText(200),
  unit: UnitSchema,
  quantity: QuantitySchema,
  /** null = "precio pendiente": the item is not in the catalog yet. */
  unitPriceCents: CentsSchema.nullable(),
  catalogItemId: IdSchema.optional(),
  /** Measures inferred from a photo stay flagged until someone confirms them. */
  toConfirm: z.boolean().default(false),
});
export type QuoteLine = z.infer<typeof QuoteLineSchema>;

export const QuoteVersionSchema = z.object({
  quoteId: IdSchema,
  providerId: IdSchema,
  version: z.number().int().min(1),
  /** Job summary written by the agent and editable by the provider. */
  title: shortText(160),
  summary: z.string().trim().max(2000),
  location: z.string().trim().max(200).optional(),
  timeline: z.string().trim().max(200).optional(),
  lines: z.array(QuoteLineSchema).max(100),
  terms: z.array(shortText(300)).max(15),
  validUntil: IsoDateSchema,
  /** S3 key of the generated PDF for this version. */
  pdfKey: z.string().max(256).optional(),
  createdAt: IsoDateSchema,
  createdBy: z.object({ type: z.enum(ACTORS), id: z.string().max(64) }),
});
export type QuoteVersion = z.infer<typeof QuoteVersionSchema>;

export const StatusHistoryEntrySchema = z.object({
  from: QuoteStatusSchema.nullable(),
  to: QuoteStatusSchema,
  at: IsoDateSchema,
  actor: z.object({ type: z.enum(ACTORS), id: z.string().max(64) }),
  version: z.number().int().min(1),
  note: z.string().max(500).optional(),
});

export const QuoteSchema = z.object({
  id: IdSchema,
  providerId: IdSchema,
  /** Human-readable number shown in the PDF, e.g. CARP01-0007. */
  number: z.string().regex(/^[A-Z0-9]{4,10}-\d{4,}$/),
  customerPhone: PhoneSchema,
  customerName: z.string().trim().max(120).optional(),
  status: QuoteStatusSchema,
  currentVersion: z.number().int().min(1),
  history: z.array(StatusHistoryEntrySchema),
  /** Agent clarification rounds already used (max 3). */
  clarificationRounds: z.number().int().min(0).max(3),
  /**
   * Random public token for /q/[token]. It is bound to `tokenVersion`; a new
   * version rotates the token so old links stop working.
   */
  publicToken: z.string().min(32).max(128).optional(),
  tokenVersion: z.number().int().min(1).optional(),
  tokenExpiresAt: IsoDateSchema.optional(),
  createdAt: IsoDateSchema,
  updatedAt: IsoDateSchema,
});
export type Quote = z.infer<typeof QuoteSchema>;
