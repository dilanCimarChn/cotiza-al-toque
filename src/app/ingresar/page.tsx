import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cognitoConfigured } from "@/lib/amplify-outputs";
import { getSession } from "@/server/auth/session";
import { getStore } from "@/server/data";
import { demoEnabled } from "@/server/env";
import { demoLogin } from "./actions";
import { CognitoLogin } from "./cognito-login";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getSession()) redirect("/panel");

  const demo = demoEnabled();
  const demoProviders = demo
    ? (await (await getStore()).listProviders()).filter((p) => p.ownerSub.startsWith("demo-"))
    : [];

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-10">
      <Link href="/" className="text-lg font-bold tracking-tight text-brand">
        Cotiza al Toque
      </Link>
      <h1 className="mt-8 text-2xl font-bold tracking-tight">Entra a tu panel</h1>

      {cognitoConfigured ? (
        <section className="mt-6">
          <CognitoLogin />
        </section>
      ) : (
        <p className="mt-4 rounded-md border border-line bg-white p-4 text-sm text-ink-soft">
          El inicio de sesión con correo se activa cuando despliegas el backend de Amplify
          (<code>npx ampx sandbox</code>). Mientras tanto, usa un negocio de prueba.
        </p>
      )}

      {demo && demoProviders.length > 0 && (
        <section className="mt-10" aria-labelledby="demo-title">
          <h2 id="demo-title" className="font-semibold">
            Probar con un negocio de ejemplo
          </h2>
          <p className="mt-1 text-sm text-ink-soft">Modo demo: datos ficticios, sin contraseña.</p>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-white">
            {demoProviders.map((p) => (
              <li key={p.id}>
                <form action={demoLogin}>
                  <input type="hidden" name="ownerSub" value={p.ownerSub} />
                  <button
                    type="submit"
                    className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-brand-tint"
                  >
                    <span>
                      <span className="block font-medium">{p.businessName}</span>
                      <span className="text-sm text-ink-soft">
                        {p.trade}
                        {p.city ? `, ${p.city}` : ""}
                      </span>
                    </span>
                    <span className="font-mono text-sm text-brand">{p.code}</span>
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
