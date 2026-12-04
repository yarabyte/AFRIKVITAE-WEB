import { randomUUID } from "node:crypto";

import pino, { type Logger } from "pino";

const isDev = process.env.NODE_ENV !== "production";

export const logger: Logger = pino({
  level: process.env.LOG_LEVEL ?? (isDev ? "debug" : "info"),
  base: { service: "web-afrikvitae" },
  ...(isDev
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
          },
        },
      }
    : {}),
});

export function createRequestId(): string {
  return randomUUID();
}

export function createRequestLogger(requestId: string): Logger {
  return logger.child({ requestId });
}
