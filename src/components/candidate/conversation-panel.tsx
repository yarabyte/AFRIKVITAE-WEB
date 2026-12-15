"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import {
  markConversationReadAction,
  pollMessagesAction,
  sendMessageAction,
} from "@/app/(candidate)/espace-candidat/messages/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { messageSchema } from "@/schemas/messaging";
import type { z } from "zod";

type Message = z.infer<typeof messageSchema>;

type ConversationPanelProps = {
  conversationId: string;
  peerName: string;
  initialMessages: Message[];
};

export function ConversationPanel({
  conversationId,
  peerName,
  initialMessages,
}: ConversationPanelProps) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void markConversationReadAction(conversationId);
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void (async () => {
        const result = await pollMessagesAction(conversationId);
        if (result.ok) setMessages(result.items);
      })();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [conversationId]);

  function handleSend() {
    const body = draft.trim();
    if (!body) return;
    setError(null);
    startTransition(async () => {
      const result = await sendMessageAction(conversationId, body);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setDraft("");
      setMessages((prev) => [...prev, result.message]);
    });
  }

  return (
    <div className="border-outline-variant bg-surface-container-lowest flex h-full min-h-[28rem] flex-col rounded-lg border">
      <header className="border-outline-variant flex items-center gap-2 border-b px-3 py-3">
        <Button asChild variant="ghost" size="icon" className="size-8 md:hidden">
          <Link href="/espace-candidat/messages" aria-label="Retour aux discussions">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <h2 className="font-heading text-on-surface text-base font-semibold">{peerName}</h2>
      </header>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
        {messages.length === 0 ? (
          <p className="text-on-surface-variant py-8 text-center text-sm">
            Aucun message pour l&apos;instant. Écrivez le premier.
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={cn("flex", m.isMine ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                  m.isMine ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface",
                )}
              >
                <p className="text-pretty whitespace-pre-wrap">{m.body}</p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-outline-variant border-t p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Écrire un message…"
            rows={2}
            disabled={pending}
            className="min-h-16 flex-1 resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <Button
            type="button"
            disabled={pending || !draft.trim()}
            onClick={handleSend}
            className="sm:self-end"
          >
            Envoyer
          </Button>
        </div>
        {error ? <p className="text-error mt-2 text-sm">{error}</p> : null}
      </div>
    </div>
  );
}
