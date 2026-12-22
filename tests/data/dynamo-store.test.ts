import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { mockClient } from "aws-sdk-client-mock";
import { beforeEach, describe, expect, it } from "vitest";
import { keys } from "@/server/data/dynamo-keys";
import { DynamoStore } from "@/server/data/dynamo-store";
import { ConflictError } from "@/server/data/store";
import { makeProvider, makeQuote, makeVersion } from "../support/fixtures";

const ddb = mockClient(DynamoDBDocumentClient);
const TABLE = "CotizaTable-test";

function conditionalFailure(name = "ConditionalCheckFailedException") {
  return Object.assign(new Error(name), { name });
}

describe("DynamoStore", () => {
  let store: DynamoStore;

  beforeEach(() => {
    ddb.reset();
    store = new DynamoStore(TABLE, new DynamoDBClient({ region: "us-east-1" }), () => 1_700_000_000_000);
  });

  it("keeps all of a provider's records under its own partition", () => {
    expect(keys.catalogItem("p1", "i1").PK).toBe("PROVIDER#p1");
    expect(keys.quote("p1", "q1").PK).toBe("PROVIDER#p1");
    expect(keys.quoteVersion("p1", "q1", 3)).toEqual({ PK: "PROVIDER#p1", SK: "VERSION#q1#000003" });
  });

  it("strips table attributes and validates items on read", async () => {
    ddb.on(GetCommand).resolves({ Item: { ...keys.provider("prov_a"), entity: "Provider", ...makeProvider() } });
    const p = await store.getProvider("prov_a");
    expect(p).toEqual(makeProvider());
    expect(p).not.toHaveProperty("PK");
  });

  it("rejects corrupted items instead of returning them", async () => {
    ddb.on(GetCommand).resolves({ Item: { ...keys.provider("prov_a"), ...makeProvider(), hourlyRateCents: 12.5 } });
    await expect(store.getProvider("prov_a")).rejects.toThrow();
  });

  it("claims the provider code and owner in the same transaction", async () => {
    ddb.on(GetCommand).resolves({});
    ddb.on(TransactWriteCommand).resolves({});
    await store.putProvider(makeProvider());
    const input = ddb.commandCalls(TransactWriteCommand)[0]!.args[0].input;
    const keysWritten = input.TransactItems!.map((t) => t.Put?.Item?.PK);
    expect(keysWritten).toEqual(["PROVIDER#prov_a", "CODE#PROVA1", "OWNER#sub-a"]);
    expect(input.TransactItems![1]!.Put!.ConditionExpression).toContain("attribute_not_exists(PK)");
  });

  it("maps a taken code to ConflictError", async () => {
    ddb.on(GetCommand).resolves({});
    ddb.on(TransactWriteCommand).rejects(conditionalFailure("TransactionCanceledException"));
    await expect(store.putProvider(makeProvider())).rejects.toThrow(ConflictError);
  });

  it("claims a message id once and reports duplicates", async () => {
    ddb.on(PutCommand).resolvesOnce({}).rejectsOnce(conditionalFailure());
    expect(await store.claimMessageId("wamid.1", 86400)).toBe(true);
    expect(await store.claimMessageId("wamid.1", 86400)).toBe(false);
    const item = ddb.commandCalls(PutCommand)[0]!.args[0].input.Item!;
    expect(item).toMatchObject({ PK: "MSG#wamid.1", ttl: 1_700_000_000 + 86400 });
  });

  it("propagates unexpected errors on message claims", async () => {
    ddb.on(PutCommand).rejects(new Error("throttled"));
    await expect(store.claimMessageId("wamid.1", 60)).rejects.toThrow("throttled");
  });

  it("uses an optimistic lock and writes the token pointer with a TTL", async () => {
    ddb.on(TransactWriteCommand).resolves({});
    await store.putQuote(
      makeQuote({ publicToken: "t".repeat(43), tokenVersion: 1, tokenExpiresAt: "2027-01-01T00:00:00.000Z" }),
      { expectedUpdatedAt: "2026-12-21T12:00:00.000Z" },
    );
    const items = ddb.commandCalls(TransactWriteCommand)[0]!.args[0].input.TransactItems!;
    expect(items[0]!.Put!.ConditionExpression).toBe("updatedAt = :expected");
    expect(items[1]!.Put!.Item).toMatchObject({
      PK: `TOKEN#${"t".repeat(43)}`,
      quoteId: "q_1",
      ttl: Date.parse("2027-01-01T00:00:00.000Z") / 1000,
    });
  });

  it("never overwrites a quote version", async () => {
    ddb.on(PutCommand).rejects(conditionalFailure());
    await expect(store.putQuoteVersion(makeVersion())).rejects.toThrow(ConflictError);
  });

  it("lists only quotes, not versions, from the provider partition", async () => {
    ddb.on(QueryCommand).resolves({ Items: [{ ...keys.quote("prov_a", "q_1"), ...makeQuote() }] });
    const quotes = await store.listQuotes("prov_a");
    expect(quotes).toHaveLength(1);
    const input = ddb.commandCalls(QueryCommand)[0]!.args[0].input;
    expect(input.ExpressionAttributeValues).toEqual({ ":pk": "PROVIDER#prov_a", ":prefix": "QUOTE#" });
  });

  it("increments the quote counter atomically", async () => {
    ddb.on(UpdateCommand).resolves({ Attributes: { value: 7 } });
    expect(await store.nextQuoteNumber("prov_a")).toBe(7);
  });
});
