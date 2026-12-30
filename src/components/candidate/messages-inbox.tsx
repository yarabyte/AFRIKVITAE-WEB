import Link from "next/link";
import { Shield } from "lucide-react";

import { ContactRequestCard } from "@/components/candidate/contact-request-card";
import { ConversationPanel } from "@/components/candidate/conversation-panel";
import { CandidatePageHeader } from "@/components/candidate/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type {
  candidateContactRequestItemSchema,
  conversationListItemSchema,
  messageSchema,
} from "@/schemas/messaging";
import type { z } from "zod";

type ContactRequest = z.infer<typeof candidateContactRequestItemSchema>;
type ConversationItem = z.infer<typeof conversationListItemSchema>;
type Message = z.infer<typeof messageSchema>;

type MessagesInboxProps = {
  pendingRequests: ContactRequest[];
  pendingCount: number;
  conversations: ConversationItem[];
  activeConversationId: string | null;
  activePeerName: string | null;
  activeMessages: Message[];
};

export function MessagesInbox({
  pendingRequests,
  pendingCount,
  conversations,
  activeConversationId,
  activePeerName,
  activeMessages,
}: MessagesInboxProps) {
  const showThread = Boolean(activeConversationId && activePeerName);

  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <CandidatePageHeader
        eyebrow="Contacts protégés"
        title="Messagerie"
        description="Échangez avec les recruteurs après acceptation, sans exposer vos coordonnées."
      />

      <div className="border-outline-variant bg-surface-container-low flex items-start gap-2 rounded-xl border p-3">
        <Shield className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
        <p className="text-on-surface-variant text-sm text-pretty">
          Vos coordonnées personnelles restent confidentielles tant que vous n&apos;acceptez pas la
          mise en relation.
        </p>
      </div>

      <div
        className={cn(
          "grid gap-4",
          showThread ? "lg:grid-cols-[minmax(0,22rem)_1fr]" : "grid-cols-1",
        )}
      >
        <div className={cn("flex flex-col gap-4", showThread ? "hidden lg:flex" : "flex")}>
          <section className="flex flex-col gap-3">
            <h2 className="font-heading text-on-surface text-base font-semibold">
              Nouvelle sollicitation ({pendingCount})
            </h2>
            {pendingRequests.length === 0 ? (
              <p className="border-outline-variant bg-surface-container-lowest text-on-surface-variant rounded-xl border border-dashed px-4 py-6 text-center text-sm">
                Aucune sollicitation en attente.
              </p>
            ) : (
              pendingRequests.map((request) => (
                <ContactRequestCard key={request.id} request={request} />
              ))
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="font-heading text-on-surface text-base font-semibold">
              Discussions actives
            </h2>
            {conversations.length === 0 ? (
              <p className="border-outline-variant bg-surface-container-lowest text-on-surface-variant rounded-xl border border-dashed px-4 py-6 text-center text-sm">
                Aucune discussion pour l&apos;instant. Acceptez une sollicitation pour commencer à
                échanger.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {conversations.map((conv) => {
                  const active = conv.id === activeConversationId;
                  return (
                    <li key={conv.id}>
                      <Link
                        href={`/espace-candidat/messages?c=${conv.id}`}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg border p-3 transition-colors",
                          active
                            ? "border-primary bg-primary/5"
                            : "border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low",
                        )}
                      >
                        <Avatar className="size-11">
                          {conv.peerLogoUrl ? <AvatarImage src={conv.peerLogoUrl} alt="" /> : null}
                          <AvatarFallback className="bg-primary text-on-primary text-sm font-semibold">
                            {conv.peerInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-heading text-on-surface truncate text-sm font-semibold">
                              {conv.peerName}
                            </h3>
                            <span className="text-on-surface-variant shrink-0 text-xs">
                              {conv.relativeTimeFr}
                            </span>
                          </div>
                          <p className="text-on-surface-variant truncate text-sm">
                            {conv.lastMessageBody ?? "Nouvelle conversation"}
                          </p>
                        </div>
                        {conv.unreadCount > 0 ? (
                          <span className="bg-error text-on-error inline-flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px]">
                            {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {showThread && activeConversationId && activePeerName ? (
          <div className={cn(!showThread && "hidden", "min-h-0")}>
            <ConversationPanel
              key={activeConversationId}
              conversationId={activeConversationId}
              peerName={activePeerName}
              initialMessages={activeMessages}
            />
          </div>
        ) : (
          <div className="border-outline-variant bg-surface-container-lowest text-on-surface-variant hidden min-h-64 items-center justify-center rounded-xl border border-dashed p-8 text-sm lg:flex">
            Sélectionnez une discussion pour afficher les messages.
          </div>
        )}
      </div>
    </div>
  );
}
