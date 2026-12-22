/**
 * Single-table key design (no GSIs needed):
 *
 *  PK                    SK                         entity
 *  PROVIDER#<id>         PROFILE                    Provider
 *  PROVIDER#<id>         ITEM#<itemId>              CatalogItem
 *  PROVIDER#<id>         QUOTE#<quoteId>            Quote
 *  PROVIDER#<id>         VERSION#<quoteId>#000001   QuoteVersion (immutable)
 *  PROVIDER#<id>         COUNTER#QUOTE              quote number counter
 *  CODE#<code>           CODE                       code → providerId (unique claim)
 *  OWNER#<sub>           OWNER                      Cognito sub → providerId (unique claim)
 *  TOKEN#<token>         TOKEN                      public token → quote (TTL)
 *  MSG#<messageId>       MSG                        processed WhatsApp message (TTL)
 *
 * Everything a provider owns lives under its own partition key.
 */
export interface Key {
  PK: string;
  SK: string;
}

const pad = (n: number) => String(n).padStart(6, "0");

export const keys = {
  provider: (providerId: string): Key => ({ PK: `PROVIDER#${providerId}`, SK: "PROFILE" }),
  codeClaim: (code: string): Key => ({ PK: `CODE#${code}`, SK: "CODE" }),
  ownerClaim: (ownerSub: string): Key => ({ PK: `OWNER#${ownerSub}`, SK: "OWNER" }),
  catalogItem: (providerId: string, itemId: string): Key => ({
    PK: `PROVIDER#${providerId}`,
    SK: `ITEM#${itemId}`,
  }),
  quote: (providerId: string, quoteId: string): Key => ({
    PK: `PROVIDER#${providerId}`,
    SK: `QUOTE#${quoteId}`,
  }),
  quoteVersion: (providerId: string, quoteId: string, version: number): Key => ({
    PK: `PROVIDER#${providerId}`,
    SK: `VERSION#${quoteId}#${pad(version)}`,
  }),
  quoteCounter: (providerId: string): Key => ({ PK: `PROVIDER#${providerId}`, SK: "COUNTER#QUOTE" }),
  token: (token: string): Key => ({ PK: `TOKEN#${token}`, SK: "TOKEN" }),
  message: (messageId: string): Key => ({ PK: `MSG#${messageId}`, SK: "MSG" }),
} as const;

export const SK_PREFIX = {
  item: "ITEM#",
  quote: "QUOTE#",
} as const;

/** Attributes the table adds on top of the entity; stripped on read. */
export const TABLE_ATTRIBUTES = ["PK", "SK", "entity", "ttl"] as const;

export function stripTableAttributes(item: Record<string, unknown>): Record<string, unknown> {
  const rest = { ...item };
  for (const attr of TABLE_ATTRIBUTES) delete rest[attr];
  return rest;
}
