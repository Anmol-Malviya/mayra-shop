/**
 * MongoDB index & IXSCAN verification script (SRS §15 / §10.3).
 * Usage:
 *   cd backend && node scripts/check-indexes.mjs
 */
import "dotenv/config";
import mongoose from "mongoose";

function findStages(plan, out = []) {
  if (!plan || typeof plan !== "object") return out;
  if (typeof plan.stage === "string") out.push(plan.stage);
  if (plan.inputStage) findStages(plan.inputStage, out);
  if (Array.isArray(plan.inputStages)) {
    for (const s of plan.inputStages) findStages(s, out);
  }
  return out;
}

const checks = [
  { collection: "orders", query: { orderNumber: "ME-EXPLAIN-CHECK" }, sort: { createdAt: -1 } },
  { collection: "payments", query: { orderId: new mongoose.Types.ObjectId(), status: "captured" } },
  { collection: "inventoryreservations", query: { status: "ACTIVE", expiresAt: { $lte: new Date() } } },
  { collection: "inventoryledgers", query: { idempotencyKey: "explain-check" } },
  { collection: "auditLogs", query: { actor: "explain-actor" }, sort: { createdAt: -1 } },
  { collection: "securityEvents", query: { severity: "HIGH" }, sort: { createdAt: -1 } },
];

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is required.");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
const db = mongoose.connection.db;

try {
  const report = [];
  for (const check of checks) {
    const col = db.collection(check.collection);
    const indexes = await col.indexes().catch(() => []);
    const cursor = col.find(check.query);
    if (check.sort) cursor.sort(check.sort);
    const explain = await cursor.explain("executionStats").catch((err) => ({ error: err.message }));
    const stages = explain.queryPlanner ? findStages(explain.queryPlanner.winningPlan) : [];
    const usesIndex = stages.includes("IXSCAN");
    const isCollScan = stages.includes("COLLSCAN");
    report.push({
      collection: check.collection,
      indexCount: indexes.length,
      stages: stages.join(" -> ") || explain.error || "UNKNOWN",
      status: usesIndex && !isCollScan ? "IXSCAN OK" : "CHECK",
    });
  }
  console.table(report);
} finally {
  await mongoose.disconnect();
}
