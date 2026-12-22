import mongoose from "mongoose";
import { WebhookEventModel } from "../src/modules/payments/webhookEvent.model.js";

export interface WebhookIndexPreflightResult {
  existingIndexes: string[];
  duplicatePairs: Array<{ _id: { provider: string; eventId: string }; count: number }>;
  hasCompoundUnique: boolean;
  hasLegacyEventIdUnique: boolean;
  applied: boolean;
}

export async function runWebhookIndexMigration(options: { apply?: boolean } = {}): Promise<WebhookIndexPreflightResult> {
  const collection = WebhookEventModel.collection;
  const indexes = await collection.indexes();
  const existingIndexes = indexes.map((idx) => idx.name ?? "");

  const hasCompoundUnique = indexes.some(
    (idx) =>
      idx.key?.provider === 1 &&
      idx.key?.eventId === 1 &&
      Boolean(idx.unique),
  );
  const legacyIndex = indexes.find(
    (idx) => idx.name === "eventId_1" && Boolean(idx.unique),
  );

  const duplicatePairs = await collection
    .aggregate<{ _id: { provider: string; eventId: string }; count: number }>([
      { $group: { _id: { provider: "$provider", eventId: "$eventId" }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ])
    .toArray();

  if (duplicatePairs.length > 0) {
    return {
      existingIndexes,
      duplicatePairs,
      hasCompoundUnique,
      hasLegacyEventIdUnique: Boolean(legacyIndex),
      applied: false,
    };
  }

  let applied = false;
  if (options.apply) {
    if (!hasCompoundUnique) {
      await collection.createIndex({ provider: 1, eventId: 1 }, { unique: true });
      applied = true;
    }
    if (legacyIndex?.name) {
      await collection.dropIndex(legacyIndex.name);
      applied = true;
    }
  }

  return {
    existingIndexes,
    duplicatePairs,
    hasCompoundUnique: hasCompoundUnique || Boolean(options.apply),
    hasLegacyEventIdUnique: Boolean(legacyIndex) && !options.apply,
    applied,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("ERROR: MONGODB_URI is required.");
    process.exit(1);
  }
  const apply = process.argv.includes("--apply");
  mongoose
    .connect(uri)
    .then(async () => {
      const result = await runWebhookIndexMigration({ apply });
      console.log(JSON.stringify(result, null, 2));
      if (result.duplicatePairs.length > 0) {
        process.exitCode = 1;
      }
    })
    .finally(() => mongoose.disconnect());
}
