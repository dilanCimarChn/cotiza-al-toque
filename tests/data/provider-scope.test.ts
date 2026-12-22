import { beforeEach, describe, expect, it } from "vitest";
import { MemoryStore } from "@/server/data/memory-store";
import { ForbiddenError, ProviderScope } from "@/server/data/provider-scope";
import { makeItem, makeProvider, makeQuote, makeVersion } from "../support/fixtures";

describe("ProviderScope permissions", () => {
  let store: MemoryStore;
  let a: ProviderScope;
  let b: ProviderScope;

  beforeEach(async () => {
    store = new MemoryStore();
    await store.putProvider(makeProvider());
    await store.putProvider(makeProvider({ id: "prov_b", ownerSub: "sub-b", code: "PROVB1" }));
    await store.putCatalogItem(makeItem());
    await store.putCatalogItem(makeItem({ id: "item_b", providerId: "prov_b", name: "Tubo PVC" }));
    await store.putQuote(makeQuote());
    await store.putQuote(makeQuote({ id: "q_b", providerId: "prov_b", number: "PROVB1-0001" }));
    await store.putQuoteVersion(makeVersion());
    a = new ProviderScope(store, "prov_a");
    b = new ProviderScope(store, "prov_b");
  });

  it("only lists the provider's own catalog and quotes", async () => {
    expect((await a.listCatalog()).map((i) => i.id)).toEqual(["item_1"]);
    expect((await b.listCatalog()).map((i) => i.id)).toEqual(["item_b"]);
    expect((await a.listQuotes()).map((q) => q.id)).toEqual(["q_1"]);
  });

  it("cannot read another provider's quote or version, even knowing its id", async () => {
    expect(await b.getQuote("q_1")).toBeNull();
    expect(await b.getQuoteVersion("q_1", 1)).toBeNull();
    expect(await a.getQuote("q_1")).not.toBeNull();
  });

  it("refuses writes that target another provider", async () => {
    await expect(b.putCatalogItem(makeItem({ id: "evil", providerId: "prov_a" }))).rejects.toThrow(ForbiddenError);
    await expect(b.putQuote(makeQuote({ status: "SENT_TO_CLIENT" }))).rejects.toThrow(ForbiddenError);
    await expect(b.putQuoteVersion(makeVersion({ version: 2 }))).rejects.toThrow(ForbiddenError);
    await expect(b.updateProvider(makeProvider())).rejects.toThrow(ForbiddenError);
    expect((await store.getQuote("prov_a", "q_1"))?.status).toBe("DRAFT");
  });

  it("deleting by id only touches the provider's own items", async () => {
    await b.deleteCatalogItem("item_1");
    expect(await a.listCatalog()).toHaveLength(1);
  });

  it("does not allow handing the business over to another user", async () => {
    await expect(a.updateProvider(makeProvider({ ownerSub: "sub-b" }))).rejects.toThrow(ForbiddenError);
  });

  it("detects a store that leaks foreign records", async () => {
    const leaky = new ProviderScope(
      { ...store, getQuote: async () => makeQuote({ providerId: "prov_a" }) } as unknown as MemoryStore,
      "prov_b",
    );
    await expect(leaky.getQuote("q_1")).rejects.toThrow(ForbiddenError);
  });
});
