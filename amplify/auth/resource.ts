import { defineAuth } from "@aws-amplify/backend";

/**
 * Cognito user pool for providers (business owners). Customers never sign in:
 * they talk through WhatsApp and open a private, expiring quote link.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
});
