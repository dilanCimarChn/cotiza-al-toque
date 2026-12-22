"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getStore } from "@/server/data";
import { DEMO_COOKIE, DEMO_OWNER_PREFIX } from "@/server/auth/session";
import { demoEnabled, env } from "@/server/env";

const DemoLoginSchema = z.object({
  ownerSub: z.string().startsWith(DEMO_OWNER_PREFIX).max(64),
});

/** Signs in as one of the sample businesses. Only exists while demo is enabled. */
export async function demoLogin(formData: FormData): Promise<void> {
  if (!demoEnabled()) throw new Error("El modo demo está desactivado");

  const { ownerSub } = DemoLoginSchema.parse({ ownerSub: formData.get("ownerSub") });
  const provider = await (await getStore()).getProviderByOwner(ownerSub);
  if (!provider) throw new Error("Negocio de demo no encontrado");

  (await cookies()).set(DEMO_COOKIE, ownerSub, {
    httpOnly: true,
    sameSite: "lax",
    secure: env().NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect("/panel");
}

export async function demoLogout(): Promise<void> {
  (await cookies()).delete(DEMO_COOKIE);
  redirect("/ingresar");
}
