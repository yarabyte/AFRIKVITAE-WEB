const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://localhost:8025";

type MailpitMessageSummary = {
  ID: string;
  To: Array<{ Address: string }>;
  Subject: string;
  Created: string;
};

type MailpitMessage = MailpitMessageSummary & {
  Text?: string;
  HTML?: string;
};

async function listMessages(): Promise<MailpitMessageSummary[]> {
  const response = await fetch(`${MAILPIT_URL}/api/v1/messages`);
  if (!response.ok) {
    throw new Error(`Mailpit indisponible (${response.status})`);
  }
  const body = (await response.json()) as { messages?: MailpitMessageSummary[] };
  return body.messages ?? [];
}

async function getMessage(id: string): Promise<MailpitMessage> {
  const response = await fetch(`${MAILPIT_URL}/api/v1/message/${id}`);
  if (!response.ok) {
    throw new Error(`Message Mailpit introuvable (${id})`);
  }
  return (await response.json()) as MailpitMessage;
}

function extractOtp(content: string): string | null {
  const match = content.match(/\b(\d{6})\b/);
  return match?.[1] ?? null;
}

/** Attend un e-mail Mailpit contenant un OTP pour l'adresse donnée. */
export async function waitForOtp(
  email: string,
  options: { subjectIncludes?: string; timeoutMs?: number } = {},
): Promise<string> {
  const timeoutMs = options.timeoutMs ?? 20_000;
  const subjectIncludes = options.subjectIncludes?.toLowerCase();
  const started = Date.now();
  const normalizedEmail = email.toLowerCase();

  while (Date.now() - started < timeoutMs) {
    const messages = await listMessages();
    const candidates = messages.filter((message) => {
      const toMatch = message.To.some((to) => to.Address.toLowerCase() === normalizedEmail);
      if (!toMatch) return false;
      if (!subjectIncludes) return true;
      return message.Subject.toLowerCase().includes(subjectIncludes);
    });

    for (const summary of candidates) {
      const full = await getMessage(summary.ID);
      const otp = extractOtp(`${full.Text ?? ""}\n${full.HTML ?? ""}`);
      if (otp) return otp;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`OTP introuvable dans Mailpit pour ${email}`);
}
