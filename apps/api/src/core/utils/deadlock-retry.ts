import { InternalServerError } from "../errors/app.error";

export async function withDeadlockRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 50
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err: unknown) {
      const sqlErr = err as { number?: number; code?: string };
      const isDeadlock = sqlErr?.number === 1205 || sqlErr?.code === "EREQUEST";
      if (!isDeadlock) {
        throw err;
      }
      if (attempt >= maxRetries) {
        throw new InternalServerError("DEADLOCK_MAX_RETRY_EXCEEDED");
      }
      attempt++;
      const jitter = Math.floor(Math.random() * 50);
      const delay = baseDelayMs * Math.pow(2, attempt - 1) + jitter;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
