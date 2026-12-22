import { CfnOutput, RemovalPolicy, type Stack } from "aws-cdk-lib";
import { AttributeType, Billing, TableV2 } from "aws-cdk-lib/aws-dynamodb";

/**
 * Single DynamoDB table (key design in src/server/data/dynamo-keys.ts).
 * On-demand billing: no cost when idle, which suits a hackathon demo.
 */
export function createDataTable(stack: Stack): TableV2 {
  const table = new TableV2(stack, "CotizaTable", {
    partitionKey: { name: "PK", type: AttributeType.STRING },
    sortKey: { name: "SK", type: AttributeType.STRING },
    billing: Billing.onDemand(),
    timeToLiveAttribute: "ttl",
    // Demo data only. Change to RETAIN before storing real customer data.
    removalPolicy: RemovalPolicy.DESTROY,
  });

  new CfnOutput(stack, "CotizaTableName", { value: table.tableName });
  return table;
}
