import { CatalogItemSchema, ProviderSchema } from "@/domain/schemas";
import type { DataStore } from "@/server/data/store";
import { buildDemoData } from "./demo-data";

/**
 * Loads the demo businesses and catalogs. Idempotent: running it twice
 * leaves the same data. Existing providers keep their owner, so a demo
 * business already claimed by a real Cognito user stays theirs.
 */
export async function seedStore(store: DataStore, now = new Date()): Promise<{ providers: number; items: number }> {
  const { providers, items } = buildDemoData(now);
  for (const provider of providers) {
    const existing = await store.getProvider(provider.id);
    await store.putProvider(
      ProviderSchema.parse(
        existing ? { ...provider, ownerSub: existing.ownerSub, createdAt: existing.createdAt } : provider,
      ),
    );
  }
  for (const item of items) {
    await store.putCatalogItem(CatalogItemSchema.parse(item));
  }
  return { providers: providers.length, items: items.length };
}
