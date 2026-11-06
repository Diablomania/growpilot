import { createHash } from "node:crypto";
import { getSupabaseServerClient } from "@/lib/supabase-server";

/**
 * Device authentication for the HTTP API.
 *
 * Devices authenticate with a unique API key passed in the `X-Device-Key`
 * header. Only the SHA-256 hash is stored in `device_api_keys.key_hash`
 * (see docs/api.md and docs/database.md).
 */

export const DEVICE_KEY_HEADER = "x-device-key";

/** SHA-256 hash of a device API key — the only form stored in the database. */
export function hashDeviceKey(rawKey: string): string {
  return createHash("sha256").update(rawKey, "utf8").digest("hex");
}

export interface AuthenticatedDevice {
  deviceId: string;
  userId: string;
  apiKeyId: string;
}

export type DeviceAuthResult =
  | { ok: true; device: AuthenticatedDevice }
  | { ok: false; status: 401; error: string };

/**
 * Validate the `X-Device-Key` header against the database.
 *
 * Returns the authenticated device (id + owning user) on success, or a 401
 * error result if the header is missing or the key is unknown/revoked.
 *
 * Uses the service-role client because `device_api_keys` has no client-facing
 * RLS policies — only the backend may read it.
 */
export async function authenticateDevice(
  request: Request,
): Promise<DeviceAuthResult> {
  const rawKey = request.headers.get(DEVICE_KEY_HEADER);

  if (!rawKey || rawKey.trim() === "") {
    return { ok: false, status: 401, error: "Missing X-Device-Key header" };
  }

  const keyHash = hashDeviceKey(rawKey);
  const supabase = getSupabaseServerClient();

  const { data, error } = await supabase
    .from("device_api_keys")
    .select(
      "id, revoked_at, device:devices!inner(id, user_id)",
    )
    .eq("key_hash", keyHash)
    .maybeSingle();

  if (error) {
    return { ok: false, status: 401, error: "Device authentication failed" };
  }

  if (!data || data.revoked_at !== null) {
    return { ok: false, status: 401, error: "Invalid or revoked device key" };
  }

  const device = Array.isArray(data.device) ? data.device[0] : data.device;
  if (!device) {
    return { ok: false, status: 401, error: "Invalid or revoked device key" };
  }

  // Fire-and-forget: update last_used_at for key rotation diagnostics.
  void supabase
    .from("device_api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id);

  return {
    ok: true,
    device: {
      deviceId: device.id,
      userId: device.user_id,
      apiKeyId: data.id,
    },
  };
}
