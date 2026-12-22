import { describe, expect, it } from "vitest";
import { CatalogItemSchema, ProviderSchema } from "@/domain/schemas";
import { MemoryStore } from "@/server/data/memory-store";
import { bsToCents, buildDemoData } from "@/seed/demo-data";
import { seedStore } from "@/seed/seed-store";

const NOW = new Date("2026-12-21T12:00:00.000Z");

describe("demo data", () => {
  const { providers, items } = buildDemoData(NOW);

  it("covers four different trades with valid records", () => {
    expect(providers.map((p) => p.code)).toEqual(["CARP01", "PLOM01", "GIGA01", "SOFT01"]);
    for (const p of providers) expect(() => ProviderSchema.parse(p)).not.toThrow();
    for (const i of items) expect(() => CatalogItemSchema.parse(i)).not.toThrow();
  });

  it("gives every provider a catalog and unique ids", () => {
    for (const p of providers) {
      expect(items.filter((i) => i.providerId === p.id).length).toBeGreaterThanOrEqual(5);
    }
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(new Set(providers.map((p) => p.whatsappPhone)).size).toBe(providers.length);
  });

  it("uses all the units the trades need", () => {
    expect(new Set(items.map((i) => i.unit))).toEqual(new Set(["hora", "pieza", "metro", "m2", "paquete", "visita"]));
  });

  it("converts Bs to integer centavos without float drift", () => {
    expect(bsToCents(3.5)).toBe(350);
    expect(bsToCents(0.1 + 0.2)).toBe(30);
    expect(bsToCents(1.005)).toBe(100);
  });

  it("seeds idempotently and keeps an existing owner", async () => {
    const store = new MemoryStore();
    await seedStore(store, NOW);
    const carp = (await store.getProvider("prov_carp01"))!;
    await store.putProvider({ ...carp, ownerSub: "real-cognito-sub" });
    const result = await seedStore(store, NOW);
    expect(result.providers).toBe(4);
    expect((await store.listProviders()).length).toBe(4);
    expect((await store.getProvider("prov_carp01"))?.ownerSub).toBe("real-cognito-sub");
    expect((await store.listCatalog("prov_carp01")).length).toBe(8);
  });
});
