export type FieldErrors = Readonly<Record<string, readonly string[]>>;

interface ApiErrorInit {
  /** HTTP status code, or 0 when the request never reached the server. */
  status: number;
  /** Stable, machine-readable code (from the API, or derived from the status). */
  code: string;
  /** Human-readable message that is safe to show to the user. */
  message: string;
  fieldErrors?: FieldErrors;
  cause?: unknown;
}

/** The only error type the API client throws (except caller-initiated aborts). */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: FieldErrors;

  constructor({ status, code, message, fieldErrors = {}, cause }: ApiErrorInit) {
    super(message, { cause });
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }

  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }
}

export const NETWORK_ERROR_MESSAGE =
  "We couldn’t reach the server. Check your internet connection and try again.";
export const TIMEOUT_MESSAGE =
  "This is taking longer than expected. Check your connection and try again.";
const SERVER_ERROR_MESSAGE = "Something went wrong on our side. Please try again in a moment.";
const CLIENT_ERROR_MESSAGE = "We couldn’t complete that request.";
const FIELD_ERROR_MESSAGE = "Please check the highlighted fields.";

const RESERVED_KEYS = new Set(["detail", "code", "non_field_errors", "field_errors"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toMessages(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  return [];
}

/**
 * Normalise an error response into an {@link ApiError}.
 *
 * Understands Django REST Framework's shapes:
 *   `{ "detail": "..." }`, `{ "field": ["..."] }` and `{ "non_field_errors": ["..."] }`,
 * plus `{ "field_errors": { "code": ["..."] } }` for fields named like the envelope's keys.
 * Non-JSON bodies (e.g. an HTML error page) are never echoed to the user.
 */
export function toApiError(status: number, body: unknown): ApiError {
  const fallback = status >= 500 ? SERVER_ERROR_MESSAGE : CLIENT_ERROR_MESSAGE;

  if (!isRecord(body)) {
    return new ApiError({ status, code: `http_${status}`, message: fallback });
  }

  const fieldErrors: Record<string, string[]> = {};
  // Nested serializers return nested objects: { contact: { email: ["…"] } } → "contact.email".
  const collect = (source: Record<string, unknown>, prefix: string, skipReserved: boolean) => {
    for (const [key, value] of Object.entries(source)) {
      if (skipReserved && !prefix && RESERVED_KEYS.has(key)) continue;
      const path = prefix ? `${prefix}.${key}` : key;
      if (isRecord(value)) {
        collect(value, path, false);
        continue;
      }
      // A list of nested objects ({ plans: [{}, { price: ["…"] }] }) → "plans.1.price".
      if (Array.isArray(value) && value.some(isRecord)) {
        value.forEach((item, index) => {
          if (isRecord(item)) collect(item, `${path}.${index}`, false);
        });
        continue;
      }
      const messages = toMessages(value);
      if (messages.length > 0) fieldErrors[path] = messages;
    }
  };
  // The envelope's own keys (code, detail…) aren't fields…
  collect(body, "", true);
  // …except under field_errors, where the API puts fields that are themselves called
  // "code" or "detail" (a subject's code), so they can't clash with the envelope.
  if (isRecord(body.field_errors)) collect(body.field_errors, "", false);

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const message =
    toMessages(body.detail)[0] ??
    toMessages(body.non_field_errors)[0] ??
    (hasFieldErrors ? FIELD_ERROR_MESSAGE : fallback);

  return new ApiError({
    status,
    code: typeof body.code === "string" ? body.code : `http_${status}`,
    message,
    fieldErrors,
  });
}
