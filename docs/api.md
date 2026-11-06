# API Protocol: Device ↔ Server

> Status: Implemented. Endpoints live in [`apps/web/src/app/api/`](../apps/web/src/app/api/).

## Authentication

- Each device has a unique **API key** issued upon registration.
- The key is passed in the `X-Device-Key` header.
- The server stores the key in hashed form (SHA-256) in `device_api_keys.key_hash` — the raw key is never persisted.
- Revoked keys (`revoked_at` set) are rejected with `401`.
- Implementation: [`apps/web/src/lib/device-auth.ts`](../apps/web/src/lib/device-auth.ts).

## Endpoints

| Method | Path | Description | Handler |
| --- | --- | --- | --- |
| `POST` | `/api/telemetry` | Batch of sensor readings | [`route.ts`](../apps/web/src/app/api/telemetry/route.ts) |
| `GET` | `/api/profile` | Current automation profile for the device | [`route.ts`](../apps/web/src/app/api/profile/route.ts) |
| `POST` | `/api/heartbeat` | Device heartbeat check | [`route.ts`](../apps/web/src/app/api/heartbeat/route.ts) |

All endpoints require the `X-Device-Key` header. Responses are JSON.

## POST /api/telemetry

Request body:

```json
{
  "readings": [
    {
      "ts": "2026-10-03T18:00:00Z",
      "temperature_c": 21.4,
      "humidity_pct": 55,
      "co2_ppm": 640,
      "soil_moisture_pct": 42,
      "ph": 6.5,
      "light_lux": 12000,
      "water_level_pct": 78,
      "payload": { "extra": "any device-specific JSON" }
    }
  ]
}
```

- `ts` is optional per reading (defaults to server time); all sensor fields are optional and nullable.
- Batch size: 1–100 readings per request.
- Response `201`:

```json
{ "accepted": 3 }
```

- On success the device is marked `online` with an updated `last_seen_at`.

## GET /api/profile

No request body. Response `200`:

```json
{
  "profile": {
    "id": "uuid",
    "name": "Tomato seedlings",
    "config": { "target_temperature_c": 22, "light_on": "06:00", "light_off": "22:00" },
    "version": 4,
    "updated_at": "2026-10-03T18:00:00Z"
  }
}
```

- Returns the active profile bound to the device; if none is bound, falls back to the device owner's active profile not bound to any device.
- If no active profile exists, returns `{ "profile": null }` — the device should keep its last known configuration.

## POST /api/heartbeat

Request body (all fields optional):

```json
{
  "status": "online",
  "firmware_version": "1.0.3",
  "uptime_sec": 86400
}
```

- `status` must be one of `online`, `offline`, `error` (defaults to `online`).
- Response `200`:

```json
{ "ok": true, "server_time": "2026-10-03T18:00:00Z" }
```

- Updates the device `status` and `last_seen_at`; `firmware_version`/`uptime_sec` are recorded as a `device_logs` entry (best-effort).

## Errors

| Code | Meaning |
| --- | --- |
| `401` | Missing, invalid, or revoked device key |
| `400` | Malformed payload (validation error, message describes the field) |
| `429` | Rate limit exceeded (planned) |
| `500` | Server-side storage failure |

Error response shape:

```json
{ "error": "readings[0].temperature_c must be a finite number" }
```

## Notes

- Devices never talk to the database directly; all writes go through this API using the service-role key (RLS strategy in [`docs/database.md`](database.md)).
- Validation is intentionally strict so firmware bugs surface immediately as `400` with a descriptive message.
