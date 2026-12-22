import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  TransactWriteCommand,
  UpdateCommand,
  type TransactWriteCommandInput,
} from "@aws-sdk/lib-dynamodb";
import type { z } from "zod";
import {
  CatalogItemSchema,
  ProviderSchema,
  QuoteSchema,
  QuoteVersionSchema,
  type CatalogItem,
  type Provider,
  type Quote,
  type QuoteVersion,
} from "@/domain/schemas";
import { SK_PREFIX, keys, stripTableAttributes } from "./dynamo-keys";
import { ConflictError, type DataStore, type PutQuoteOptions, type TokenRef } from "./store";

type TransactItem = NonNullable<TransactWriteCommandInput["TransactItems"]>[number];

function isConditionFailure(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === "ConditionalCheckFailedException" || name === "TransactionCanceledException";
}

function parse<S extends z.ZodType>(schema: S, item: Record<string, unknown> | undefined): z.infer<S> | null {
  return item ? schema.parse(stripTableAttributes(item)) : null;
}

/** DynamoDB implementation of DataStore over a single table (see dynamo-keys.ts). */
export class DynamoStore implements DataStore {
  private readonly doc: DynamoDBDocumentClient;

  constructor(
    private readonly tableName: string,
    client: DynamoDBClient = new DynamoDBClient({}),
    private readonly now: () => number = Date.now,
  ) {
    this.doc = DynamoDBDocumentClient.from(client, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }

  private async get(key: { PK: string; SK: string }) {
    const out = await this.doc.send(new GetCommand({ TableName: this.tableName, Key: key, ConsistentRead: true }));
    return out.Item;
  }

  private async queryPrefix(pk: string, prefix: string) {
    const items: Record<string, unknown>[] = [];
    let ExclusiveStartKey: Record<string, unknown> | undefined;
    do {
      const out = await this.doc.send(
        new QueryCommand({
          TableName: this.tableName,
          KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
          ExpressionAttributeValues: { ":pk": pk, ":prefix": prefix },
          ExclusiveStartKey,
        }),
      );
      items.push(...(out.Items ?? []));
      ExclusiveStartKey = out.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    return items;
  }

  private async transact(items: TransactItem[], conflictMessage: string) {
    try {
      await this.doc.send(new TransactWriteCommand({ TransactItems: items }));
    } catch (error) {
      if (isConditionFailure(error)) throw new ConflictError(conflictMessage);
      throw error;
    }
  }

  // ------------------------------------------------------------ Providers

  async getProvider(providerId: string) {
    return parse(ProviderSchema, await this.get(keys.provider(providerId)));
  }

  private async providerFromClaim(key: { PK: string; SK: string }) {
    const claim = await this.get(key);
    const providerId = claim?.providerId;
    return typeof providerId === "string" ? this.getProvider(providerId) : null;
  }

  async getProviderByOwner(ownerSub: string) {
    return this.providerFromClaim(keys.ownerClaim(ownerSub));
  }

  async getProviderByCode(code: string) {
    return this.providerFromClaim(keys.codeClaim(code));
  }

  async listProviders() {
    const providers: Provider[] = [];
    let ExclusiveStartKey: Record<string, unknown> | undefined;
    do {
      const out = await this.doc.send(
        new ScanCommand({
          TableName: this.tableName,
          FilterExpression: "SK = :sk",
          ExpressionAttributeValues: { ":sk": "PROFILE" },
          ExclusiveStartKey,
        }),
      );
      for (const item of out.Items ?? []) providers.push(ProviderSchema.parse(stripTableAttributes(item)));
      ExclusiveStartKey = out.LastEvaluatedKey;
    } while (ExclusiveStartKey);
    return providers;
  }

  async putProvider(provider: Provider) {
    const previous = await this.getProvider(provider.id);
    const claim = (key: { PK: string; SK: string }): TransactItem => ({
      Put: {
        TableName: this.tableName,
        Item: { ...key, entity: "Claim", providerId: provider.id },
        ConditionExpression: "attribute_not_exists(PK) OR providerId = :id",
        ExpressionAttributeValues: { ":id": provider.id },
      },
    });
    const items: TransactItem[] = [
      { Put: { TableName: this.tableName, Item: { ...keys.provider(provider.id), entity: "Provider", ...provider } } },
      claim(keys.codeClaim(provider.code)),
      claim(keys.ownerClaim(provider.ownerSub)),
    ];
    if (previous && previous.code !== provider.code) {
      items.push({ Delete: { TableName: this.tableName, Key: keys.codeClaim(previous.code) } });
    }
    await this.transact(items, "El código o el usuario ya pertenecen a otro negocio");
  }

  // ------------------------------------------------------------ Catalog

  async listCatalog(providerId: string) {
    const items = await this.queryPrefix(keys.provider(providerId).PK, SK_PREFIX.item);
    return items.map((i) => CatalogItemSchema.parse(stripTableAttributes(i)));
  }

  async putCatalogItem(item: CatalogItem) {
    await this.doc.send(
      new PutCommand({
        TableName: this.tableName,
        Item: { ...keys.catalogItem(item.providerId, item.id), entity: "CatalogItem", ...item },
      }),
    );
  }

  async deleteCatalogItem(providerId: string, itemId: string) {
    await this.doc.send(new DeleteCommand({ TableName: this.tableName, Key: keys.catalogItem(providerId, itemId) }));
  }

  // ------------------------------------------------------------ Quotes

  async listQuotes(providerId: string) {
    const items = await this.queryPrefix(keys.provider(providerId).PK, SK_PREFIX.quote);
    return items
      .map((i) => QuoteSchema.parse(stripTableAttributes(i)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getQuote(providerId: string, quoteId: string) {
    return parse(QuoteSchema, await this.get(keys.quote(providerId, quoteId)));
  }

  async getQuoteRefByToken(token: string): Promise<TokenRef | null> {
    const item = await this.get(keys.token(token));
    if (!item || typeof item.providerId !== "string" || typeof item.quoteId !== "string") return null;
    return { providerId: item.providerId, quoteId: item.quoteId };
  }

  async putQuote(quote: Quote, options: PutQuoteOptions = {}) {
    const put: TransactItem = {
      Put: {
        TableName: this.tableName,
        Item: { ...keys.quote(quote.providerId, quote.id), entity: "Quote", ...quote },
        ...(options.expectedUpdatedAt !== undefined
          ? {
              ConditionExpression: "updatedAt = :expected",
              ExpressionAttributeValues: { ":expected": options.expectedUpdatedAt },
            }
          : {}),
      },
    };
    const items: TransactItem[] = [put];
    if (quote.publicToken) {
      // Stale token items are harmless: readers must check quote.publicToken === token.
      const ttl = quote.tokenExpiresAt ? Math.floor(Date.parse(quote.tokenExpiresAt) / 1000) : undefined;
      items.push({
        Put: {
          TableName: this.tableName,
          Item: { ...keys.token(quote.publicToken), entity: "Token", providerId: quote.providerId, quoteId: quote.id, ttl },
        },
      });
    }
    await this.transact(items, "La cotización cambió mientras la editabas");
  }

  async getQuoteVersion(providerId: string, quoteId: string, version: number) {
    return parse(QuoteVersionSchema, await this.get(keys.quoteVersion(providerId, quoteId, version)));
  }

  async putQuoteVersion(version: QuoteVersion) {
    try {
      await this.doc.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            ...keys.quoteVersion(version.providerId, version.quoteId, version.version),
            entity: "QuoteVersion",
            ...version,
          },
          ConditionExpression: "attribute_not_exists(PK)",
        }),
      );
    } catch (error) {
      if (isConditionFailure(error)) throw new ConflictError(`La versión ${version.version} ya existe`);
      throw error;
    }
  }

  async nextQuoteNumber(providerId: string) {
    const out = await this.doc.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: keys.quoteCounter(providerId),
        UpdateExpression: "ADD #n :one SET entity = :entity",
        ExpressionAttributeNames: { "#n": "value" },
        ExpressionAttributeValues: { ":one": 1, ":entity": "Counter" },
        ReturnValues: "UPDATED_NEW",
      }),
    );
    const value = out.Attributes?.value;
    if (typeof value !== "number") throw new Error("Contador de cotizaciones inválido");
    return value;
  }

  // ------------------------------------------------------------ Idempotency

  async claimMessageId(messageId: string, ttlSeconds: number) {
    const nowSeconds = Math.floor(this.now() / 1000);
    try {
      await this.doc.send(
        new PutCommand({
          TableName: this.tableName,
          Item: { ...keys.message(messageId), entity: "Message", ttl: nowSeconds + ttlSeconds },
          ConditionExpression: "attribute_not_exists(PK) OR #ttl < :now",
          ExpressionAttributeNames: { "#ttl": "ttl" },
          ExpressionAttributeValues: { ":now": nowSeconds },
        }),
      );
      return true;
    } catch (error) {
      if (isConditionFailure(error)) return false;
      throw error;
    }
  }
}
