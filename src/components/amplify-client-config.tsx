"use client";

import { Amplify } from "aws-amplify";
import { amplifyOutputs, cognitoConfigured } from "@/lib/amplify-outputs";

// Configure once at module load, on the client, with SSR cookie storage so
// the server can read the same Cognito session.
if (cognitoConfigured) {
  Amplify.configure(amplifyOutputs, { ssr: true });
}

export function AmplifyClientConfig() {
  return null;
}
