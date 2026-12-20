import { env } from "@/env";

type Level = "debug" | "info" | "warn" | "error";
const RANK: Record<Level, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const SENSITIVE_KEY = /password|token|authorization|cookie|secret/i;

export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [
      key,
      SENSITIVE_KEY.test(key) ? "[REDACTED]" : redact(inner),
    ]),
  );
}

// Server reads LOG_LEVEL; the browser only reports warnings and errors.
const minLevel = (): Level => (typeof window === "undefined" ? env.LOG_LEVEL : "warn");

function write(level: Level, message: string, context?: Record<string, unknown>) {
  if (RANK[level] < RANK[minLevel()]) return;
  const line = JSON.stringify({
    level,
    message,
    time: new Date().toISOString(),
    ...(redact(context ?? {}) as Record<string, unknown>),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => write("debug", message, context),
  info: (message: string, context?: Record<string, unknown>) => write("info", message, context),
  warn: (message: string, context?: Record<string, unknown>) => write("warn", message, context),
  error: (message: string, context?: Record<string, unknown>) => write("error", message, context),
};
