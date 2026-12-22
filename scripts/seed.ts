/**
 * Loads the four sample businesses.
 *   npm run seed                                  → local JSON store (.data/demo-store.json)
 *   DATA_BACKEND=dynamodb TABLE_NAME=... npm run seed  → DynamoDB (uses your AWS credentials)
 */
import { DynamoStore } from "../src/server/data/dynamo-store";
import { MemoryStore } from "../src/server/data/memory-store";
import type { DataStore } from "../src/server/data/store";
import { seedStore } from "../src/seed/seed-store";

async function main() {
  const backend = process.env.DATA_BACKEND ?? "memory";
  let store: DataStore;
  if (backend === "dynamodb") {
    const table = process.env.TABLE_NAME;
    if (!table) throw new Error("Falta TABLE_NAME (ver amplify_outputs.json → custom.tableName)");
    store = new DynamoStore(table);
  } else {
    store = new MemoryStore({ filePath: process.env.DEMO_STORE_FILE ?? ".data/demo-store.json" });
  }
  const result = await seedStore(store);
  console.log(`Listo: ${result.providers} negocios y ${result.items} ítems de catálogo (${backend}).`);
}

main().catch((error: unknown) => {
  console.error("No se pudo cargar los datos de ejemplo:", error instanceof Error ? error.message : error);
  process.exit(1);
});
