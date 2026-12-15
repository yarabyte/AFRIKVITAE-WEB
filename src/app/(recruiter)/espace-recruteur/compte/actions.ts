"use server";

import { revalidatePath } from "next/cache";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import { getInvoicePdfUrl } from "@/server/services/billing-invoice.service";
import { cancelSubscription } from "@/server/services/billing-subscription.service";

export type AccountActionResult =
  { ok: true; message: string; downloadUrl?: string } | { ok: false; message: string };

function fail(error: unknown): AccountActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  return { ok: false, message: "Une erreur est survenue." };
}

export async function cancelSubscriptionAction(): Promise<AccountActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    await cancelSubscription(viewer);
    revalidatePath("/espace-recruteur/compte");
    return {
      ok: true,
      message: "Résiliation planifiée à la fin de la période en cours.",
    };
  } catch (e) {
    return fail(e);
  }
}

export async function downloadInvoiceAction(invoiceId: string): Promise<AccountActionResult> {
  try {
    const viewer = await requireSpaceViewer(["RECRUITER"]);
    const pdf = await getInvoicePdfUrl(viewer, invoiceId);
    return {
      ok: true,
      message: "Facture prête.",
      downloadUrl: pdf.downloadUrl,
    };
  } catch (e) {
    return fail(e);
  }
}
