/**
 * Lightweight SRS §15 NFR latency probe (zero external dependencies).
 * Usage:
 *   BASE_URL=http://localhost:5000 AUTH_TOKEN=<jwt> node scripts/perf-check.mjs
 */

const baseUrl = (process.env.BASE_URL || "http://localhost:5000").replace(/\/$/, "");
const authToken = process.env.AUTH_TOKEN || "";
const samples = Number(process.env.SAMPLES || 25);

const targets = [
  { name: "/health/live", path: "/health/live", budgetMs: 200, auth: false },
  { name: "/health/ready", path: "/health/ready", budgetMs: 200, auth: false },
  { name: "GET /api/v1/products", path: "/api/v1/products?limit=20", budgetMs: 500, auth: false },
  { name: "GET /api/v1/admin/audit-logs", path: "/api/v1/admin/audit-logs?limit=20", budgetMs: 1000, auth: true },
  { name: "GET /api/v1/developer/overview", path: "/api/v1/developer/overview", budgetMs: 2500, auth: true },
  { name: "GET /api/v1/security/overview", path: "/api/v1/security/overview", budgetMs: 2500, auth: true },
];

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function measure(target) {
  if (target.auth && !authToken) {
    return { name: target.name, skipped: true, reason: "AUTH_TOKEN not set" };
  }

  const headers = target.auth ? { authorization: `Bearer ${authToken}` } : {};
  const durations = [];
  const statuses = new Map();

  for (let i = 0; i < samples; i += 1) {
    const start = performance.now();
    const res = await fetch(`${baseUrl}${target.path}`, { headers });
    await res.arrayBuffer();
    durations.push(performance.now() - start);
    statuses.set(res.status, (statuses.get(res.status) ?? 0) + 1);
  }

  durations.sort((a, b) => a - b);
  const p50 = Number(percentile(durations, 50).toFixed(1));
  const p95 = Number(percentile(durations, 95).toFixed(1));
  const p99 = Number(percentile(durations, 99).toFixed(1));
  const pass = p95 <= target.budgetMs;

  return {
    name: target.name,
    p50Ms: p50,
    p95Ms: p95,
    p99Ms: p99,
    budgetMs: target.budgetMs,
    statuses: Object.fromEntries(statuses),
    result: pass ? "PASS" : "FAIL",
  };
}

const results = [];
for (const target of targets) {
  results.push(await measure(target));
}

console.log(`NFR latency report for ${baseUrl} (${samples} samples/endpoint)`);
console.table(results);

const failed = results.filter((r) => r.result === "FAIL");
if (failed.length > 0) {
  process.exitCode = 1;
}
