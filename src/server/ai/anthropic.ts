import Anthropic from "@anthropic-ai/sdk";

import { env } from "@/env";

let client: Anthropic | null = null;

/** Client Anthropic, ou `null` si aucune clé n'est configurée. */
export function getAnthropicClient(): Anthropic | null {
  if (!env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1 });
  return client;
}
