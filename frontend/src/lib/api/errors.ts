/**
 * Turns whatever the API client returned as an error into a short sentence
 * a user can read. The backend sends errors as
 * { error: { code, message, request_id, details } }, but request validation
 * uses FastAPI's { detail: [{ msg }] } shape and network failures throw, so
 * every shape is handled here once instead of per call site.
 */
export function readableError(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null) {
    const e = error as {
      error?: { message?: unknown };
      detail?: unknown;
      message?: unknown;
    };
    if (typeof e.error?.message === "string" && e.error.message.length > 0) {
      return e.error.message;
    }
    if (Array.isArray(e.detail) && e.detail.length > 0) {
      const first = e.detail[0] as { msg?: unknown };
      if (first && typeof first.msg === "string" && first.msg.length > 0) {
        return first.msg;
      }
    }
    if (typeof e.detail === "string" && e.detail.length > 0) {
      return e.detail;
    }
    if (typeof e.message === "string" && e.message.length > 0) {
      return e.message;
    }
  }
  return fallback;
}
