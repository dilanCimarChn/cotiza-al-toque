import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getProviderContext, getSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Registra tu negocio" };

/** Signed-in user without a business yet. The registration form arrives in phase 2. */
export default async function WelcomePage() {
  const session = await getSession();
  if (!session) redirect("/ingresar");
  if (await getProviderContext()) redirect("/panel");

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-10">
      <h1 className="text-2xl font-bold tracking-tight">Registra tu negocio</h1>
      <p className="mt-3 text-ink-soft">
        Tu cuenta está lista, pero todavía no tiene un negocio. Pronto podrás registrar aquí tu
        catálogo, tarifas y condiciones.
      </p>
      <div className="mt-6">
        <SignOutButton mode={session.mode} />
      </div>
    </main>
  );
}
