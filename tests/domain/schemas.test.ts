import { describe, expect, it } from "vitest";
import {
  CatalogItemSchema,
  CentsSchema,
  PhoneSchema,
  ProviderCodeSchema,
  QuantitySchema,
  QuoteLineSchema,
} from "@/domain/schemas";

describe("schemas", () => {
  it("accepts only integer, non-negative centavos", () => {
    expect(CentsSchema.safeParse(45000).success).toBe(true);
    expect(CentsSchema.safeParse(0).success).toBe(true);
    expect(CentsSchema.safeParse(450.5).success).toBe(false);
    expect(CentsSchema.safeParse(-1).success).toBe(false);
    expect(CentsSchema.safeParse("450").success).toBe(false);
  });

  it("validates WhatsApp-style phone numbers", () => {
    expect(PhoneSchema.safeParse("59170000001").success).toBe(true);
    expect(PhoneSchema.safeParse("+59170000001").success).toBe(false);
    expect(PhoneSchema.safeParse("123").success).toBe(false);
  });

  it("validates provider codes", () => {
    expect(ProviderCodeSchema.safeParse("CARP01").success).toBe(true);
    expect(ProviderCodeSchema.safeParse("carp01").success).toBe(false);
    expect(ProviderCodeSchema.safeParse("AB").success).toBe(false);
  });

  it("allows quantities with up to 3 decimals", () => {
    expect(QuantitySchema.safeParse(2.375).success).toBe(true);
    expect(QuantitySchema.safeParse(0.1).success).toBe(true);
    expect(QuantitySchema.safeParse(1.2345).success).toBe(false);
    expect(QuantitySchema.safeParse(0).success).toBe(false);
  });

  it("represents a pending price as null", () => {
    const line = QuoteLineSchema.parse({
      id: "l1",
      kind: "material",
      description: "Vidrio templado 6 mm",
      unit: "m2",
      quantity: 1.5,
      unitPriceCents: null,
    });
    expect(line.unitPriceCents).toBeNull();
    expect(line.toConfirm).toBe(false);
  });

  it("rejects catalog items with an unknown unit", () => {
    const result = CatalogItemSchema.safeParse({
      id: "i1",
      providerId: "p1",
      kind: "material",
      name: "Melamina",
      unit: "kilo",
      priceCents: 100,
      aliases: [],
      active: true,
      updatedAt: "2026-12-21T00:00:00.000Z",
    });
    expect(result.success).toBe(false);
  });
});
