"use client";

import { signOut } from "aws-amplify/auth";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { demoLogout } from "@/app/ingresar/actions";

const buttonClass = "rounded-md px-3 py-2 text-sm font-medium text-ink-soft hover:bg-brand-tint hover:text-ink";

export function SignOutButton({ mode }: { mode: "cognito" | "demo" }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (mode === "demo") {
    return (
      <form action={demoLogout}>
        <button type="submit" className={buttonClass}>
          Salir
        </button>
      </form>
    );
  }

  return (
    <button
      type="button"
      className={buttonClass}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOut();
          router.replace("/ingresar");
          router.refresh();
        })
      }
    >
      {pending ? "Saliendo…" : "Salir"}
    </button>
  );
}
