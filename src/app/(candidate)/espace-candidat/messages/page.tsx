import { Suspense } from "react";

import { MessagesInbox } from "@/components/candidate/messages-inbox";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSpaceViewer } from "@/server/auth/require-space";
import { listCandidateContactRequests } from "@/server/services/contact-request.service";
import {
  listConversations,
  listMessages,
  markConversationRead,
} from "@/server/services/conversation.service";

export const instant = false;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

async function MessagesBody({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const viewer = await requireSpaceViewer(["CANDIDATE"]);
  const activeConversationId = firstParam(searchParams.c) ?? null;

  const [pending, conversations] = await Promise.all([
    listCandidateContactRequests(viewer, { status: "PENDING", limit: 20 }),
    listConversations(viewer, { limit: 50 }),
  ]);

  let activeMessages: Awaited<ReturnType<typeof listMessages>>["items"] = [];
  let activePeerName: string | null = null;

  if (activeConversationId) {
    const active = conversations.items.find((c) => c.id === activeConversationId);
    if (active) {
      activePeerName = active.peerName;
      const [messages] = await Promise.all([
        listMessages(viewer, activeConversationId, { limit: 50 }),
        markConversationRead(viewer, activeConversationId),
      ]);
      activeMessages = messages.items;
    }
  }

  return (
    <MessagesInbox
      pendingRequests={pending.items}
      pendingCount={pending.pendingCount}
      conversations={conversations.items}
      activeConversationId={activePeerName ? activeConversationId : null}
      activePeerName={activePeerName}
      activeMessages={activeMessages}
    />
  );
}

function MessagesFallback() {
  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <Skeleton className="h-12 w-48 rounded-lg" />
      <Skeleton className="h-16 w-full rounded-md" />
      <Skeleton className="h-40 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />
    </div>
  );
}

export default async function CandidateMessagesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <Suspense fallback={<MessagesFallback />}>
      <MessagesBody searchParams={params} />
    </Suspense>
  );
}
