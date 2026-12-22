import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { requireProvider } from "@/server/auth/session";

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const { provider, session } = await requireProvider();

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-5 py-3">
          <Link href="/panel" className="min-w-0">
            <span className="block truncate font-semibold">{provider.businessName}</span>
            <span className="block text-xs text-ink-soft">Cotiza al Toque</span>
          </Link>
          <div className="flex items-center gap-2">
            {session.mode === "demo" && (
              <span className="rounded-full bg-pending-tint px-2.5 py-1 text-xs font-semibold text-pending">
                Modo demo
              </span>
            )}
            <SignOutButton mode={session.mode} />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-4xl flex-1 px-5 py-6">{children}</div>
    </div>
  );
}
