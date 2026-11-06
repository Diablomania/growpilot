/**
 * Shared validation helpers for the device HTTP API (docs/api.md).
 *
 * Validation is intentionally strict: devices send well-formed JSON, and
 * anything else is rejected with 400 so firmware bugs surface immediately.
 */

export interface ValidationError {
  status: 400;
  error: string;
}

/** Parse the request body as a JSON object. */
export async function parseJsonObject(
  request: Request,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; error: ValidationError }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, error: { status: 400, error: "Body must be valid JSON" } };
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, error: { status: 400, error: "Body must be a JSON object" } };
  }

  return { ok: true, body: raw as Record<string, unknown> };
}

/** Parse an ISO-8601 timestamp string; returns undefined when absent. */
export function parseTimestamp(
  value: unknown,
  field: string,
): { ok: true; ts?: string } | { ok: false; error: ValidationError } {
  if (value === undefined || value === null) return { ok: true };

  if (typeof value !== "string") {
    return { ok: false, error: { status: 400, error: `"${field}" must be an ISO-8601 string` } };
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: { status: 400, error: `"${field}" must be a valid ISO-8601 timestamp` } };
  }

  return { ok: true, ts: date.toISOString() };
}

/** Parse an optional finite number field. */
export function parseOptionalNumber(
  value: unknown,
  field: string,
): { ok: true; value?: number } | { ok: false; error: ValidationError } {
  if (value === undefined || value === null) return { ok: true };

  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { ok: false, error: { status: 400, error: `"${field}" must be a finite number` } };
  }

  return { ok: true, value };
}

/** Parse an optional string field. */
export function parseOptionalString(
  value: unknown,
  field: string,
): { ok: true; value?: string } | { ok: false; error: ValidationError } {
  if (value === undefined || value === null) return { ok: true };

  if (typeof value !== "string") {
    return { ok: false, error: { status: 400, error: `"${field}" must be a string` } };
  }

  return { ok: true, value };
}

/** Standard JSON error response for the device API. */
export function jsonError(status: number, error: string, extra?: Record<string, unknown>): Response {
  return Response.json({ error, ...extra }, { status });
}
