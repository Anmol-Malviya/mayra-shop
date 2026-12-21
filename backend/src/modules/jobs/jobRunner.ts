import crypto from "node:crypto";
import {
  ScheduledJobRunModel,
  type IScheduledJobRun,
  type ScheduledJobName,
} from "./scheduledJobRun.model.js";

export interface JobExecutionResult {
  processedCount?: number;
  failedCount?: number;
  resourceRef?: string;
}

export interface RunTrackedJobOptions {
  attempt?: number;
  resourceRef?: string;
  executionId?: string;
}

/**
 * Wraps a background job execution in a tracked `scheduledJobRuns` document.
 * Records start time, duration, item counts, and any failure reason for the Operations Panel.
 */
export async function runTrackedJob(
  jobName: ScheduledJobName,
  fn: (ctx: { executionId: string }) => Promise<JobExecutionResult | void>,
  options: RunTrackedJobOptions = {},
): Promise<IScheduledJobRun> {
  const executionId = options.executionId ?? crypto.randomUUID();
  const startedAt = new Date();

  const run = await ScheduledJobRunModel.create({
    jobName,
    executionId,
    status: "running",
    startedAt,
    attempt: options.attempt ?? 1,
    processedCount: 0,
    failedCount: 0,
    resourceRef: options.resourceRef,
  });

  try {
    const result = (await fn({ executionId })) ?? {};
    const finishedAt = new Date();
    const durationMs = Math.max(0, finishedAt.getTime() - startedAt.getTime());

    const completed = await ScheduledJobRunModel.findByIdAndUpdate(
      run._id,
      {
        $set: {
          status: "completed",
          finishedAt,
          durationMs,
          processedCount: result.processedCount ?? 0,
          failedCount: result.failedCount ?? 0,
          ...(result.resourceRef !== undefined ? { resourceRef: result.resourceRef } : {}),
        },
      },
      { new: true },
    ).lean<IScheduledJobRun>();

    return completed ?? run;
  } catch (err) {
    const finishedAt = new Date();
    const durationMs = Math.max(0, finishedAt.getTime() - startedAt.getTime());
    const errorMessage = (err instanceof Error ? err.message : String(err)).slice(0, 1000);

    await ScheduledJobRunModel.findByIdAndUpdate(run._id, {
      $set: {
        status: "failed",
        finishedAt,
        durationMs,
        errorMessage,
      },
    });

    throw err;
  }
}
