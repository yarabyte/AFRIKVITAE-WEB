import { NextResponse } from "next/server";

import { env } from "@/env";
import { expireContactRequests } from "@/server/jobs/contact-requests";
import { sendDigests } from "@/server/jobs/digests";
import { runExpireOffersJob } from "@/server/jobs/expire-offers";
import { processJobQueue } from "@/server/jobs/job-queue";
import { reconcilePayments } from "@/server/jobs/payments-reconcile";
import { sendProfileReminders } from "@/server/jobs/profile-reminders";
import { runPrivacyPurge } from "@/server/jobs/privacy";
import { runJob } from "@/server/jobs/run-job";
import { runSavedSearchAlerts } from "@/server/jobs/saved-search-alerts";
import { processSubscriptions } from "@/server/jobs/subscriptions";
import { createRequestId, logger } from "@/server/logger";

export const runtime = "nodejs";

const JOBS = new Set([
  "subscriptions",
  "payments-reconcile",
  "offers",
  "contact-requests",
  "digests",
  "saved-search-alerts",
  "profile-reminders",
  "privacy",
  "job-queue",
]);

function authorize(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${env.CRON_SECRET}`;
  return header === expected;
}

export async function POST(request: Request, context: { params: Promise<{ job: string }> }) {
  const requestId = createRequestId();
  const { job } = await context.params;
  const log = logger.child({ requestId, job });

  if (!authorize(request)) {
    log.warn("cron.unauthorized");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!JOBS.has(job)) {
    return NextResponse.json({ error: "Unknown job" }, { status: 404 });
  }

  const url = new URL(request.url);
  const mode = url.searchParams.get("mode") === "weekly" ? "weekly" : "daily";

  const result = await runJob(job, async () => {
    switch (job) {
      case "subscriptions":
        return processSubscriptions();
      case "payments-reconcile":
        return reconcilePayments();
      case "offers":
        return runExpireOffersJob();
      case "contact-requests":
        return expireContactRequests();
      case "digests":
        return sendDigests(mode);
      case "saved-search-alerts":
        return runSavedSearchAlerts();
      case "profile-reminders":
        return sendProfileReminders();
      case "privacy":
        return runPrivacyPurge();
      case "job-queue":
        return processJobQueue();
      default:
        return {};
    }
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}
