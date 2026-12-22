"use client";

import { Authenticator, translations } from "@aws-amplify/ui-react";
import "@aws-amplify/ui-react/styles.css";
import { I18n } from "aws-amplify/utils";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

I18n.putVocabularies(translations);
I18n.setLanguage("es");

function GoToPanel() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/panel");
    router.refresh();
  }, [router]);
  return <p className="text-center text-sm text-ink-soft">Entrando a tu panel…</p>;
}

export function CognitoLogin() {
  return (
    <Authenticator signUpAttributes={["email"]}>
      <GoToPanel />
    </Authenticator>
  );
}
