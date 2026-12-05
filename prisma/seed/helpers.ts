import { createHash, randomBytes } from "node:crypto";

import { hashPassword } from "better-auth/crypto";

export const DEMO_PASSWORD = "Demo2026!";

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Stable deterministic id for seed entities (Better Auth style string ids). */
export function seedId(prefix: string, key: string): string {
  const hash = createHash("sha256").update(`${prefix}:${key}`).digest("hex").slice(0, 24);
  return `${prefix}_${hash}`;
}

export async function hashDemoPassword(): Promise<string> {
  return hashPassword(DEMO_PASSWORD);
}

export function randomToken(): string {
  return randomBytes(16).toString("hex");
}
