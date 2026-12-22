import "server-only";
import { z } from "zod";

const boolFlag = z
  .enum(["true", "false", "1", "0", ""])
  .optional()
  .transform((v) => v === "true" || v === "1");

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    /** Enables the demo login, the /demo chat simulator and the mock payment screen. */
    DEMO_MODE: boolFlag,
    /** memory: local JSON file (demo/tests). dynamodb: the Amplify-provisioned table. */
    DATA_BACKEND: z.enum(["memory", "dynamodb"]).default("memory"),
    TABLE_NAME: z.string().min(1).optional(),
    DEMO_STORE_FILE: z.string().default(".data/demo-store.json"),
    /** Public number of the system's WhatsApp line (digits only). Not a secret. */
    WHATSAPP_DISPLAY_NUMBER: z.string().regex(/^\d{8,15}$/).default("15550000000"),
  })
  .refine((env) => env.DATA_BACKEND !== "dynamodb" || env.TABLE_NAME, {
    message: "TABLE_NAME es obligatorio cuando DATA_BACKEND=dynamodb",
    path: ["TABLE_NAME"],
  });

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | undefined;

/** Parsed, validated environment. Never contains secret values in logs. */
export function env(): Env {
  cached ??= EnvSchema.parse(process.env);
  return cached;
}

/** Demo features are on in local development or when DEMO_MODE is explicitly set. */
export function demoEnabled(): boolean {
  const e = env();
  return e.DEMO_MODE || e.NODE_ENV === "development";
}
