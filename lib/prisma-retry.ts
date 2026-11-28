const TRANSIENT_DATABASE_ERROR_CODES = new Set(["P1001", "P1006", "P1017", "P2031"]);

export const MAX_DATABASE_ATTEMPTS = 3;

export function isTransientDatabaseError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;

  const candidate = error as { code?: unknown; message?: unknown };
  if (typeof candidate.code === "string" && TRANSIENT_DATABASE_ERROR_CODES.has(candidate.code)) {
    return true;
  }

  if (typeof candidate.message !== "string") return false;
  const message = candidate.message.toLowerCase();
  return (
    message.includes("can't reach database server") ||
    message.includes("could not reach database") ||
    (message.includes("timed out") && message.includes("database"))
  );
}

export function retryDelayMs(attempt: number): number {
  return 250 * 2 ** Math.max(0, attempt);
}

export async function withRetries<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_DATABASE_ATTEMPTS; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (!isTransientDatabaseError(error) || attempt === MAX_DATABASE_ATTEMPTS - 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs(attempt)));
    }
  }

  throw lastError;
}
