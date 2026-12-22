import { defineStorage } from "@aws-amplify/backend";

/**
 * Private bucket for logos, incoming WhatsApp media and generated PDFs.
 * No browser gets direct access: the server and the Lambdas read and write
 * with their own IAM roles and hand out short-lived presigned URLs.
 */
export const storage = defineStorage({
  name: "cotizaFiles",
});
