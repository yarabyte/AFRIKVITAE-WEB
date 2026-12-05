import { prisma } from "@/server/db";

const cache = new Map<string, { value: unknown; at: number }>();
const TTL_MS = 30_000;

export async function getAppSetting<T>(key: string, fallback: T): Promise<T> {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < TTL_MS) {
    return cached.value as T;
  }
  const row = await prisma.appSetting.findUnique({ where: { key } });
  const value = (row?.value as T | undefined) ?? fallback;
  cache.set(key, { value, at: Date.now() });
  return value;
}

export function clearSettingsCache(): void {
  cache.clear();
}
