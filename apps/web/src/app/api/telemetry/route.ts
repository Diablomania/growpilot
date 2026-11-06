import { authenticateDevice } from "@/lib/device-auth";
import {
  jsonError,
  parseJsonObject,
  parseOptionalNumber,
  parseTimestamp,
  type ValidationError,
} from "@/lib/api-validation";
import { getSupabaseServerClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/telemetry — batch of sensor readings (docs/api.md).
 *
 * Auth: X-Device-Key header. Writes are performed with the service-role
 * client because `telemetry` has no insert policies (RLS strategy in
 * docs/database.md).
 */

const MAX_BATCH_SIZE = 100;

interface Reading {
  ts?: string;
  temperature_c?: number;
  humidity_pct?: number;
  co2_ppm?: number;
  soil_moisture_pct?: number;
  ph?: number;
  light_lux?: number;
  water_level_pct?: number;
  payload?: Record<string, unknown>;
}

function parseReading(raw: unknown, index: number): { ok: true; reading: Reading } | { ok: false; error: ValidationError } {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, error: { status: 400, error: `readings[${index}] must be an object` } };
  }

  const obj = raw as Record<string, unknown>;
  const reading: Reading = {};

  const ts = parseTimestamp(obj.ts, `readings[${index}].ts`);
  if (!ts.ok) return ts;
  reading.ts = ts.ts;

  const numericFields: Array<[string, keyof Reading]> = [
    ["temperature_c", "temperature_c"],
    ["humidity_pct", "humidity_pct"],
    ["co2_ppm", "co2_ppm"],
    ["soil_moisture_pct", "soil_moisture_pct"],
    ["ph", "ph"],
    ["light_lux", "light_lux"],
    ["water_level_pct", "water_level_pct"],
  ];
  for (const [field, key] of numericFields) {
    const parsed = parseOptionalNumber(obj[field], `readings[${index}].${field}`);
    if (!parsed.ok) return parsed;
    if (parsed.value !== undefined) (reading[key] as number) = parsed.value;
  }

  if (obj.payload !== undefined) {
    if (typeof obj.payload !== "object" || obj.payload === null || Array.isArray(obj.payload)) {
      return { ok: false, error: { status: 400, error: `readings[${index}].payload must be an object` } };
    }
    reading.payload = obj.payload as Record<string, unknown>;
  }

  return { ok: true, reading };
}

export async function POST(request: Request): Promise<Response> {
  const auth = await authenticateDevice(request);
  if (!auth.ok) return jsonError(auth.status, auth.error);

  const parsed = await parseJsonObject(request);
  if (!parsed.ok) return jsonError(parsed.error.status, parsed.error.error);

  const readingsRaw = parsed.body.readings;
  if (!Array.isArray(readingsRaw) || readingsRaw.length === 0) {
    return jsonError(400, `"readings" must be a non-empty array`);
  }
  if (readingsRaw.length > MAX_BATCH_SIZE) {
    return jsonError(400, `"readings" must not exceed ${MAX_BATCH_SIZE} items`);
  }

  const rows: Array<Record<string, unknown>> = [];
  for (let i = 0; i < readingsRaw.length; i++) {
    const result = parseReading(readingsRaw[i], i);
    if (!result.ok) return jsonError(result.error.status, result.error.error);
    rows.push({
      device_id: auth.device.deviceId,
      ts: result.reading.ts ?? new Date().toISOString(),
      temperature_c: result.reading.temperature_c ?? null,
      humidity_pct: result.reading.humidity_pct ?? null,
      co2_ppm: result.reading.co2_ppm ?? null,
      soil_moisture_pct: result.reading.soil_moisture_pct ?? null,
      ph: result.reading.ph ?? null,
      light_lux: result.reading.light_lux ?? null,
      water_level_pct: result.reading.water_level_pct ?? null,
      payload: result.reading.payload ?? null,
    });
  }

  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("telemetry").insert(rows);

  if (error) {
    return jsonError(500, "Failed to store telemetry", { detail: error.message });
  }

  // Mark the device as seen on successful telemetry delivery.
  void supabase
    .from("devices")
    .update({ status: "online", last_seen_at: new Date().toISOString() })
    .eq("id", auth.device.deviceId);

  return Response.json({ accepted: rows.length }, { status: 201 });
}
