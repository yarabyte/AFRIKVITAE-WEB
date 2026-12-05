import { logger } from "@/server/logger";

export type JobResult = {
  job: string;
  ok: boolean;
  durationMs: number;
  details?: Record<string, unknown>;
  error?: string;
};

export async function runJob(
  job: string,
  fn: () => Promise<Record<string, unknown>>,
): Promise<JobResult> {
  const started = Date.now();
  const log = logger.child({ job });
  try {
    const details = await fn();
    const durationMs = Date.now() - started;
    log.info({ durationMs, ...details }, "cron.job_ok");
    return { job, ok: true, durationMs, details };
  } catch (error) {
    const durationMs = Date.now() - started;
    const message = error instanceof Error ? error.message : "unknown";
    log.error({ err: error, durationMs }, "cron.job_failed");
    return { job, ok: false, durationMs, error: message };
  }
}
