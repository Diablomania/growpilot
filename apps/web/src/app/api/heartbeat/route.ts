import { authenticateDevice } from "@/lib/device-auth";
import { jsonError, parseJsonObject, parseOptionalNumber, parseOptionalString } from "@/lib/api-validation";
import { getSupabaseServerClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/heartbeat — device heartbeat check (docs/api.md).
 *
 * Auth: X-Device-Key header. Updates the device status/last_seen_at and
 * optionally records a device log entry.
 */
export async function POST(request: Request): Promise<Response> {
  const auth = await authenticateDevice(request);
  if (!auth.ok) return jsonError(auth.status, auth.error);

  const parsed = await parseJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error.status, parsed.error.error);

  const status = parseOptionalString(parsed.body.status, "status");
  if (!status.ok) return jsonError(status.error.status, status.error.error);
  if (status.value !== undefined && !["online", "offline", "error"].includes(status.value)) {
    return jsonError(400, `"status" must be one of: online, offline, error`);
  }

  const firmwareVersion = parseOptionalString(parsed.body.firmware_version, "firmware_version");
  if (!firmwareVersion.ok) return jsonError(firmwareVersion.error.status, firmwareVersion.error.error);

  const uptimeSec = parseOptionalNumber(parsed.body.uptime_sec, "uptime_sec");
  if (!uptimeSec.ok) return jsonError(uptimeSec.error.status, uptimeSec.error.error);

  const now = new Date().toISOString();
  const supabase = getSupabaseServerClient();

  const { error } = await supabase
    .from("devices")
    .update({
      status: status.value ?? "online",
      last_seen_at: now,
    })
    .eq("id", auth.device.deviceId);

  if (error) {
    return jsonError(500, "Failed to update device heartbeat", { detail: error.message });
  }

  // Optional diagnostic log entry (best-effort, never fails the heartbeat).
  if (firmwareVersion.value !== undefined || uptimeSec.value !== undefined) {
    void supabase.from("device_logs").insert({
      device_id: auth.device.deviceId,
      level: "info",
      message: "heartbeat",
      payload: {
        firmware_version: firmwareVersion.value ?? null,
        uptime_sec: uptimeSec.value ?? null,
      },
    });
  }

  return Response.json({ ok: true, server_time: now }, { status: 200 });
}
