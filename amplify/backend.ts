import { defineBackend } from "@aws-amplify/backend";
import { auth } from "./auth/resource";
import { createDataTable } from "./data/table";
import { storage } from "./storage/resource";

/**
 * Phase 1: Cognito (providers), private S3 bucket and the DynamoDB table.
 * Later phases add the WhatsApp webhook, the SQS queue with its dead-letter
 * queue and the worker Lambda that calls Bedrock and Transcribe.
 */
const backend = defineBackend({
  auth,
  storage,
});

const dataStack = backend.createStack("CotizaData");
const table = createDataTable(dataStack);

backend.addOutput({
  custom: {
    tableName: table.tableName,
  },
});
