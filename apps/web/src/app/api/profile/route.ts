import { authenticateDevice } from "@/lib/device-auth";
import { jsonError } from "@/lib/api-validation";
import { getSupabaseServerClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/profile — current automation profile for the device (docs/api.md).
 *
 * Auth: X-Device-Key header. Returns the active profile bound to the device;
 * if none is bound, falls back to the device owner's single active profile.
 */
export async function GET(request: Request): Promise<Response> {
  const auth = await authenticateDevice(request);
  if (!auth.ok) return jsonError(auth.status, auth.error);

  const supabase = getSupabaseServerClient();

  // Prefer a profile explicitly bound to this device...
  let result = await supabase
    .from("automation_profiles")
    .select("id, name, config, version, updated_at")
    .eq("is_active", true)
    .eq("device_id", auth.device.deviceId)
    .limit(1)
    .maybeSingle();

  // ...otherwise fall back to the owner's active profile not bound to any device.
  if (!result.error && !result.data) {
    result = await supabase
      .from("automation_profiles")
      .select("id, name, config, version, updated_at")
      .eq("is_active", true)
      .eq("user_id", auth.device.userId)
      .is("device_id", null)
      .limit(1)
      .maybeSingle();
  }

  if (result.error) {
    return jsonError(500, "Failed to load automation profile", { detail: result.error.message });
  }

  const data = result.data;

  if (!data) {
    return Response.json({ profile: null }, { status: 200 });
  }

  return Response.json(
    {
      profile: {
        id: data.id,
        name: data.name,
        config: data.config,
        version: data.version,
        updated_at: data.updated_at,
      },
    },
    { status: 200 },
  );
}
