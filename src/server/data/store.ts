import type { CatalogItem, Provider, Quote, QuoteVersion } from "@/domain/schemas";

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export interface PutQuoteOptions {
  /** Optimistic lock: the write fails if the stored quote changed since this timestamp. */
  expectedUpdatedAt?: string;
}

export interface TokenRef {
  providerId: string;
  quoteId: string;
}

/**
 * Low-level persistence. Provider-scoped methods take the providerId as part
 * of the key, so a record can only be found under its own provider.
 * Application code inside the provider panel must use `ProviderScope`
 * instead of calling this directly.
 */
export interface DataStore {
  // Providers
  getProvider(providerId: string): Promise<Provider | null>;
  getProviderByOwner(ownerSub: string): Promise<Provider | null>;
  getProviderByCode(code: string): Promise<Provider | null>;
  /** Only for the demo login screen and seed scripts. */
  listProviders(): Promise<Provider[]>;
  /** Fails with ConflictError if the code or owner already belongs to another provider. */
  putProvider(provider: Provider): Promise<void>;

  // Catalog
  listCatalog(providerId: string): Promise<CatalogItem[]>;
  putCatalogItem(item: CatalogItem): Promise<void>;
  deleteCatalogItem(providerId: string, itemId: string): Promise<void>;

  // Quotes
  listQuotes(providerId: string): Promise<Quote[]>;
  getQuote(providerId: string, quoteId: string): Promise<Quote | null>;
  getQuoteRefByToken(token: string): Promise<TokenRef | null>;
  putQuote(quote: Quote, options?: PutQuoteOptions): Promise<void>;
  getQuoteVersion(providerId: string, quoteId: string, version: number): Promise<QuoteVersion | null>;
  /** Versions are immutable: writing an existing version fails with ConflictError. */
  putQuoteVersion(version: QuoteVersion): Promise<void>;
  /** Atomic, per-provider counter for human-readable quote numbers. */
  nextQuoteNumber(providerId: string): Promise<number>;

  // Idempotency
  /** Returns true the first time a message id is seen, false for duplicates. */
  claimMessageId(messageId: string, ttlSeconds: number): Promise<boolean>;
}
