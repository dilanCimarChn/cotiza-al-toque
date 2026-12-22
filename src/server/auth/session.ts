import "server-only";
import { createServerRunner } from "@aws-amplify/adapter-nextjs";
import { fetchAuthSession } from "aws-amplify/auth/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Provider } from "@/domain/schemas";
import { amplifyOutputs, cognitoConfigured } from "@/lib/amplify-outputs";
import { getStore, ProviderScope } from "../data";
import { demoEnabled } from "../env";

export const DEMO_COOKIE = "cat_demo_owner";
/** Demo owners are the fixed `ownerSub` of the seeded sample businesses. */
export const DEMO_OWNER_PREFIX = "demo-";

export interface Session {
  ownerSub: string;
  mode: "cognito" | "demo";
}

const runner = cognitoConfigured ? createServerRunner({ config: amplifyOutputs }) : null;

async function cognitoSub(): Promise<string | null> {
  if (!runner) return null;
  try {
    return await runner.runWithAmplifyServerContext({
      nextServerContext: { cookies },
      operation: async (ctx) => {
        const session = await fetchAuthSession(ctx);
        const sub = session.tokens?.idToken?.payload.sub;
        return typeof sub === "string" ? sub : null;
      },
    });
  } catch {
    return null;
  }
}

/** Current signed-in user, from Cognito or (only with demo enabled) the demo cookie. */
export const getSession = cache(async (): Promise<Session | null> => {
  // Read cookies first, always: it marks every page that checks the session
  // as request-time, so Next.js never prerenders a private page as static.
  const cookieStore = await cookies();

  const sub = await cognitoSub();
  if (sub) return { ownerSub: sub, mode: "cognito" };

  if (demoEnabled()) {
    const demoOwner = cookieStore.get(DEMO_COOKIE)?.value;
    if (demoOwner?.startsWith(DEMO_OWNER_PREFIX)) return { ownerSub: demoOwner, mode: "demo" };
  }
  return null;
});

export interface ProviderContext {
  session: Session;
  provider: Provider;
  scope: ProviderScope;
}

/** Provider context for the signed-in user, or null if they have no business yet. */
export const getProviderContext = cache(async (): Promise<ProviderContext | null> => {
  const session = await getSession();
  if (!session) return null;
  const store = await getStore();
  const provider = await store.getProviderByOwner(session.ownerSub);
  if (!provider) return null;
  return { session, provider, scope: new ProviderScope(store, provider.id) };
});

/** Use at the top of every panel page and server action. */
export async function requireProvider(): Promise<ProviderContext> {
  const session = await getSession();
  if (!session) redirect("/ingresar");
  const ctx = await getProviderContext();
  if (!ctx) redirect("/bienvenida");
  return ctx;
}
