import type { CatalogItem, Provider, Quote, QuoteVersion } from "@/domain/schemas";
import type { DataStore } from "./store";

export class ForbiddenError extends Error {
  constructor(message = "No tienes acceso a este recurso") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/**
 * The only door the provider panel has to the data. Built from the signed-in
 * session, it binds every read and write to that provider's id, and it
 * double-checks ownership on whatever the store returns.
 */
export class ProviderScope {
  constructor(
    private readonly store: DataStore,
    readonly providerId: string,
  ) {}

  private assertOwned<T extends { providerId: string }>(record: T | null): T | null {
    if (record && record.providerId !== this.providerId) throw new ForbiddenError();
    return record;
  }

  private assertWritable(record: { providerId: string }): void {
    if (record.providerId !== this.providerId) throw new ForbiddenError();
  }

  async getProvider(): Promise<Provider | null> {
    return this.store.getProvider(this.providerId);
  }

  async updateProvider(provider: Provider): Promise<void> {
    if (provider.id !== this.providerId) throw new ForbiddenError();
    const current = await this.store.getProvider(this.providerId);
    if (current && current.ownerSub !== provider.ownerSub) {
      throw new ForbiddenError("No se puede transferir el negocio a otro usuario");
    }
    await this.store.putProvider(provider);
  }

  async listCatalog(): Promise<CatalogItem[]> {
    const items = await this.store.listCatalog(this.providerId);
    return items.filter((i) => i.providerId === this.providerId);
  }

  async putCatalogItem(item: CatalogItem): Promise<void> {
    this.assertWritable(item);
    await this.store.putCatalogItem(item);
  }

  async deleteCatalogItem(itemId: string): Promise<void> {
    await this.store.deleteCatalogItem(this.providerId, itemId);
  }

  async listQuotes(): Promise<Quote[]> {
    const quotes = await this.store.listQuotes(this.providerId);
    return quotes.filter((q) => q.providerId === this.providerId);
  }

  async getQuote(quoteId: string): Promise<Quote | null> {
    return this.assertOwned(await this.store.getQuote(this.providerId, quoteId));
  }

  async putQuote(quote: Quote, expectedUpdatedAt?: string): Promise<void> {
    this.assertWritable(quote);
    await this.store.putQuote(quote, expectedUpdatedAt === undefined ? {} : { expectedUpdatedAt });
  }

  async getQuoteVersion(quoteId: string, version: number): Promise<QuoteVersion | null> {
    return this.assertOwned(await this.store.getQuoteVersion(this.providerId, quoteId, version));
  }

  async putQuoteVersion(version: QuoteVersion): Promise<void> {
    this.assertWritable(version);
    await this.store.putQuoteVersion(version);
  }
}
