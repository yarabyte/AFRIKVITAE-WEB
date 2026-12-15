"use server";

import { revalidatePath } from "next/cache";

import { requireSpaceViewer } from "@/server/auth/require-space";
import { isAppError } from "@/server/http/errors";
import {
  acceptContactRequest,
  blockContactRequest,
  ignoreContactRequest,
} from "@/server/services/contact-request.service";
import {
  listMessages,
  markConversationRead,
  sendMessage,
} from "@/server/services/conversation.service";
import { createReport } from "@/server/services/report.service";

export type MessagingActionResult =
  { ok: true; conversationId?: string | null; message?: string } | { ok: false; message: string };

function fail(error: unknown): MessagingActionResult {
  if (isAppError(error)) return { ok: false, message: error.message };
  return { ok: false, message: "Une erreur est survenue." };
}

function revalidateMessages() {
  revalidatePath("/espace-candidat/messages");
}

export async function acceptContactAction(requestId: string): Promise<MessagingActionResult> {
  try {
    const viewer = await requireSpaceViewer(["CANDIDATE"]);
    const result = await acceptContactRequest(viewer, requestId);
    revalidateMessages();
    return { ok: true, conversationId: result.conversationId };
  } catch (e) {
    return fail(e);
  }
}

export async function ignoreContactAction(requestId: string): Promise<MessagingActionResult> {
  try {
    const viewer = await requireSpaceViewer(["CANDIDATE"]);
    await ignoreContactRequest(viewer, requestId);
    revalidateMessages();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function blockContactAction(requestId: string): Promise<MessagingActionResult> {
  try {
    const viewer = await requireSpaceViewer(["CANDIDATE"]);
    await blockContactRequest(viewer, requestId);
    revalidateMessages();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function reportOrganizationAction(
  organizationId: string,
): Promise<MessagingActionResult> {
  try {
    const viewer = await requireSpaceViewer(["CANDIDATE"]);
    await createReport(viewer, {
      targetType: "ORGANIZATION",
      targetId: organizationId,
      reason: "OTHER",
      details: "Signalement depuis la messagerie candidat.",
    });
    return { ok: true, message: "Signalement envoyé." };
  } catch (e) {
    return fail(e);
  }
}

export async function sendMessageAction(
  conversationId: string,
  body: string,
): Promise<
  | { ok: true; message: Awaited<ReturnType<typeof sendMessage>>["message"] }
  | { ok: false; message: string }
> {
  try {
    const viewer = await requireSpaceViewer(["CANDIDATE"]);
    const result = await sendMessage(viewer, conversationId, body);
    revalidateMessages();
    return { ok: true, message: result.message };
  } catch (e) {
    const err = fail(e);
    return { ok: false, message: err.ok ? "Une erreur est survenue." : err.message };
  }
}

export async function markConversationReadAction(
  conversationId: string,
): Promise<MessagingActionResult> {
  try {
    const viewer = await requireSpaceViewer(["CANDIDATE"]);
    await markConversationRead(viewer, conversationId);
    revalidateMessages();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function pollMessagesAction(conversationId: string) {
  try {
    const viewer = await requireSpaceViewer(["CANDIDATE"]);
    const [messages] = await Promise.all([
      listMessages(viewer, conversationId, { limit: 50 }),
      markConversationRead(viewer, conversationId),
    ]);
    return { ok: true as const, items: messages.items };
  } catch (e) {
    const err = fail(e);
    return {
      ok: false as const,
      message: err.ok ? "Une erreur est survenue." : err.message,
      items: [] as Awaited<ReturnType<typeof listMessages>>["items"],
    };
  }
}
