import "server-only";
import { seedStore } from "@/seed/seed-store";
import { demoEnabled, env } from "../env";
import { DynamoStore } from "./dynamo-store";
import { MemoryStore } from "./memory-store";
import type { DataStore } from "./store";

const globalForStore = globalThis as unknown as { __cotizaStore?: Promise<DataStore> };

async function createStore(): Promise<DataStore> {
  const e = env();
  if (e.DATA_BACKEND === "dynamodb") {
    return new DynamoStore(e.TABLE_NAME!);
  }
  const store = new MemoryStore({ filePath: e.DEMO_STORE_FILE });
  // A fresh local store starts with the four sample businesses.
  if (demoEnabled() && (await store.listProviders()).length === 0) {
    await seedStore(store);
  }
  return store;
}

/** Process-wide store (survives Next.js hot reloads in development). */
export function getStore(): Promise<DataStore> {
  globalForStore.__cotizaStore ??= createStore();
  return globalForStore.__cotizaStore;
}

export { ConflictError } from "./store";
export type { DataStore } from "./store";
export { ProviderScope, ForbiddenError } from "./provider-scope";
