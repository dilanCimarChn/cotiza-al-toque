import type { CatalogItem, Provider, Quote, QuoteVersion } from "@/domain/schemas";

export const T0 = "2026-12-21T12:00:00.000Z";

export function makeProvider(overrides: Partial<Provider> = {}): Provider {
  return {
    id: "prov_a",
    ownerSub: "sub-a",
    code: "PROVA1",
    businessName: "Negocio A",
    trade: "Carpintería",
    whatsappPhone: "59170000001",
    hourlyRateCents: 5000,
    defaultEstimatedHours: 4,
    visitFeeCents: 0,
    validityDays: 15,
    depositPercent: 50,
    terms: ["Anticipo del 50 %"],
    currency: "BOB",
    createdAt: T0,
    updatedAt: T0,
    ...overrides,
  };
}

export function makeItem(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: "item_1",
    providerId: "prov_a",
    kind: "material",
    name: "Melamina 18 mm",
    unit: "pieza",
    priceCents: 45000,
    aliases: [],
    active: true,
    updatedAt: T0,
    ...overrides,
  };
}

export function makeQuote(overrides: Partial<Quote> = {}): Quote {
  return {
    id: "q_1",
    providerId: "prov_a",
    number: "PROVA1-0001",
    customerPhone: "59170009999",
    status: "DRAFT",
    currentVersion: 1,
    history: [],
    clarificationRounds: 0,
    createdAt: T0,
    updatedAt: T0,
    ...overrides,
  };
}

export function makeVersion(overrides: Partial<QuoteVersion> = {}): QuoteVersion {
  return {
    quoteId: "q_1",
    providerId: "prov_a",
    version: 1,
    title: "Ropero de melamina",
    summary: "Ropero de 2 puertas",
    lines: [],
    terms: [],
    validUntil: "2027-01-05T12:00:00.000Z",
    createdAt: T0,
    createdBy: { type: "agent", id: "agent" },
    ...overrides,
  };
}
