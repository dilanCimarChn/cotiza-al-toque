import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryStore } from "@/server/data/memory-store";
import { ConflictError } from "@/server/data/store";
import { makeProvider, makeQuote, makeVersion } from "../support/fixtures";

describe("MemoryStore", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  it("finds providers by owner and by code", async () => {
    const store = new MemoryStore();
    await store.putProvider(makeProvider());
    expect((await store.getProviderByOwner("sub-a"))?.id).toBe("prov_a");
    expect((await store.getProviderByCode("PROVA1"))?.id).toBe("prov_a");
    expect(await store.getProviderByCode("NOPE99")).toBeNull();
  });

  it("keeps provider codes and owners unique", async () => {
    const store = new MemoryStore();
    await store.putProvider(makeProvider());
    await expect(store.putProvider(makeProvider({ id: "prov_x", ownerSub: "sub-x" }))).rejects.toThrow(
      ConflictError,
    );
    await expect(store.putProvider(makeProvider({ id: "prov_x", code: "OTHER1" }))).rejects.toThrow(ConflictError);
    await store.putProvider(makeProvider({ businessName: "Renombrado" }));
  });

  it("claims each WhatsApp message id only once until it expires", async () => {
    let now = 1_000_000;
    const store = new MemoryStore({ now: () => now });
    expect(await store.claimMessageId("wamid.1", 60)).toBe(true);
    expect(await store.claimMessageId("wamid.1", 60)).toBe(false);
    expect(await store.claimMessageId("wamid.2", 60)).toBe(true);
    now += 61_000;
    expect(await store.claimMessageId("wamid.1", 60)).toBe(true);
  });

  it("rejects stale quote writes (optimistic lock)", async () => {
    const store = new MemoryStore();
    await store.putQuote(makeQuote());
    await store.putQuote(makeQuote({ updatedAt: "2026-12-21T12:05:00.000Z" }), {
      expectedUpdatedAt: "2026-12-21T12:00:00.000Z",
    });
    await expect(
      store.putQuote(makeQuote({ status: "PROVIDER_REVIEW" }), { expectedUpdatedAt: "2026-12-21T12:00:00.000Z" }),
    ).rejects.toThrow(ConflictError);
  });

  it("never overwrites an existing quote version", async () => {
    const store = new MemoryStore();
    await store.putQuoteVersion(makeVersion());
    await expect(store.putQuoteVersion(makeVersion({ title: "otro" }))).rejects.toThrow(ConflictError);
  });

  it("numbers quotes per provider", async () => {
    const store = new MemoryStore();
    expect(await store.nextQuoteNumber("prov_a")).toBe(1);
    expect(await store.nextQuoteNumber("prov_a")).toBe(2);
    expect(await store.nextQuoteNumber("prov_b")).toBe(1);
  });

  it("finds a quote by its public token", async () => {
    const store = new MemoryStore();
    await store.putQuote(makeQuote({ publicToken: "t".repeat(43) }));
    expect(await store.getQuoteRefByToken("t".repeat(43))).toEqual({ providerId: "prov_a", quoteId: "q_1" });
    expect(await store.getQuoteRefByToken("x".repeat(43))).toBeNull();
  });

  it("persists to a JSON file when asked", async () => {
    const dir = mkdtempSync(join(tmpdir(), "cat-store-"));
    dirs.push(dir);
    const file = join(dir, "store.json");
    await new MemoryStore({ filePath: file }).putProvider(makeProvider());
    expect((await new MemoryStore({ filePath: file }).getProvider("prov_a"))?.code).toBe("PROVA1");
  });

  it("returns copies, so callers cannot mutate stored data", async () => {
    const store = new MemoryStore();
    await store.putQuote(makeQuote());
    const q = await store.getQuote("prov_a", "q_1");
    q!.status = "DEPOSIT_PAID";
    expect((await store.getQuote("prov_a", "q_1"))?.status).toBe("DRAFT");
  });
});
