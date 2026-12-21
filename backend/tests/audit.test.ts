import { describe, expect, it } from "vitest";
import * as auditService from "../src/modules/audit/audit.service.js";
import { AuditLogModel } from "../src/modules/audit/auditLog.model.js";

describe("audit.service", () => {
  it("redacts sensitive fields recursively", () => {
    const redacted = auditService.redactSensitiveData({
      status: "suspended",
      password: "secret-value",
      nested: {
        apiKey: "rk_live_123",
        authorization: "Bearer eyJ...",
        safeField: "ok",
      },
      items: [{ cvv: "123", name: "Kurta" }],
    });

    expect(redacted).toEqual({
      status: "suspended",
      password: "[REDACTED]",
      nested: {
        apiKey: "[REDACTED]",
        authorization: "[REDACTED]",
        safeField: "ok",
      },
      items: [{ cvv: "[REDACTED]", name: "Kurta" }],
    });
  });

  it("exposes no update or delete helpers", () => {
    const exportedNames = Object.keys(auditService);
    expect(exportedNames.some((n) => /update|delete|remove|erase/i.test(n))).toBe(false);
  });
});

describe("AuditLogModel append-only guard", () => {
  it("blocks mutation and deletion queries", async () => {
    await expect(
      AuditLogModel.updateOne({ actor: "a" }, { $set: { action: "x" } }),
    ).rejects.toThrow(/append-only/i);

    await expect(
      AuditLogModel.updateMany({ actor: "a" }, { $set: { action: "x" } }),
    ).rejects.toThrow(/append-only/i);

    await expect(
      AuditLogModel.findOneAndUpdate({ actor: "a" }, { $set: { action: "x" } }),
    ).rejects.toThrow(/append-only/i);

    await expect(AuditLogModel.deleteOne({ actor: "a" })).rejects.toThrow(/append-only/i);
    await expect(AuditLogModel.deleteMany({ actor: "a" })).rejects.toThrow(/append-only/i);
    await expect(AuditLogModel.findOneAndDelete({ actor: "a" })).rejects.toThrow(/append-only/i);
  });
});
