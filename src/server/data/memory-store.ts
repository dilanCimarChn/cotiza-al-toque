import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { CatalogItem, Provider, Quote, QuoteVersion } from "@/domain/schemas";
import { ConflictError, type DataStore, type PutQuoteOptions, type TokenRef } from "./store";

interface Snapshot {
  providers: Record<string, Provider>;
  catalog: Record<string, CatalogItem>; // key: providerId/itemId
  quotes: Record<string, Quote>; // key: providerId/quoteId
  versions: Record<string, QuoteVersion>; // key: providerId/quoteId/version
  counters: Record<string, number>;
  messages: Record<string, number>; // messageId -> expiresAt (epoch ms)
}

const empty = (): Snapshot => ({
  providers: {},
  catalog: {},
  quotes: {},
  versions: {},
  counters: {},
  messages: {},
});

const clone = <T>(value: T): T => structuredClone(value);

/**
 * In-memory store for tests and DEMO_MODE. With `filePath`, it saves a JSON
 * snapshot after every write so local data survives dev-server restarts.
 */
export class MemoryStore implements DataStore {
  private data: Snapshot;

  constructor(
    private readonly options: { filePath?: string; now?: () => number } = {},
  ) {
    this.data = options.filePath && existsSync(/*turbopackIgnore: true*/ options.filePath)
      ? { ...empty(), ...(JSON.parse(readFileSync(/*turbopackIgnore: true*/ options.filePath, "utf8")) as Partial<Snapshot>) }
      : empty();
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  private persist(): void {
    if (!this.options.filePath) return;
    mkdirSync(/*turbopackIgnore: true*/ dirname(this.options.filePath), { recursive: true });
    writeFileSync(/*turbopackIgnore: true*/ this.options.filePath, JSON.stringify(this.data, null, 2));
  }

  async getProvider(providerId: string) {
    const p = this.data.providers[providerId];
    return p ? clone(p) : null;
  }

  async getProviderByOwner(ownerSub: string) {
    const p = Object.values(this.data.providers).find((x) => x.ownerSub === ownerSub);
    return p ? clone(p) : null;
  }

  async getProviderByCode(code: string) {
    const p = Object.values(this.data.providers).find((x) => x.code === code);
    return p ? clone(p) : null;
  }

  async listProviders() {
    return Object.values(this.data.providers).map(clone);
  }

  async putProvider(provider: Provider) {
    for (const other of Object.values(this.data.providers)) {
      if (other.id === provider.id) continue;
      if (other.code === provider.code) throw new ConflictError(`El código ${provider.code} ya está en uso`);
      if (other.ownerSub === provider.ownerSub) throw new ConflictError("Este usuario ya tiene un negocio");
    }
    this.data.providers[provider.id] = clone(provider);
    this.persist();
  }

  async listCatalog(providerId: string) {
    return Object.values(this.data.catalog)
      .filter((i) => i.providerId === providerId)
      .map(clone);
  }

  async putCatalogItem(item: CatalogItem) {
    this.data.catalog[`${item.providerId}/${item.id}`] = clone(item);
    this.persist();
  }

  async deleteCatalogItem(providerId: string, itemId: string) {
    delete this.data.catalog[`${providerId}/${itemId}`];
    this.persist();
  }

  async listQuotes(providerId: string) {
    return Object.values(this.data.quotes)
      .filter((q) => q.providerId === providerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(clone);
  }

  async getQuote(providerId: string, quoteId: string) {
    const q = this.data.quotes[`${providerId}/${quoteId}`];
    return q ? clone(q) : null;
  }

  async getQuoteRefByToken(token: string): Promise<TokenRef | null> {
    const q = Object.values(this.data.quotes).find((x) => x.publicToken === token);
    return q ? { providerId: q.providerId, quoteId: q.id } : null;
  }

  async putQuote(quote: Quote, options: PutQuoteOptions = {}) {
    const key = `${quote.providerId}/${quote.id}`;
    const existing = this.data.quotes[key];
    if (options.expectedUpdatedAt !== undefined && existing?.updatedAt !== options.expectedUpdatedAt) {
      throw new ConflictError("La cotización cambió mientras la editabas");
    }
    this.data.quotes[key] = clone(quote);
    this.persist();
  }

  async getQuoteVersion(providerId: string, quoteId: string, version: number) {
    const v = this.data.versions[`${providerId}/${quoteId}/${version}`];
    return v ? clone(v) : null;
  }

  async putQuoteVersion(version: QuoteVersion) {
    const key = `${version.providerId}/${version.quoteId}/${version.version}`;
    if (this.data.versions[key]) throw new ConflictError(`La versión ${version.version} ya existe`);
    this.data.versions[key] = clone(version);
    this.persist();
  }

  async nextQuoteNumber(providerId: string) {
    const next = (this.data.counters[providerId] ?? 0) + 1;
    this.data.counters[providerId] = next;
    this.persist();
    return next;
  }

  async claimMessageId(messageId: string, ttlSeconds: number) {
    const now = this.now();
    const expiresAt = this.data.messages[messageId];
    if (expiresAt !== undefined && expiresAt > now) return false;
    this.data.messages[messageId] = now + ttlSeconds * 1000;
    this.persist();
    return true;
  }
}
