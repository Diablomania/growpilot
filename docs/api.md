# API Protocol: Device ↔ Server

> Status: Draft (design phase).

## Authentication

- Each device has a unique **API key** issued upon registration.
- The key is passed in the `X-Device-Key` header.
- The server stores the key in hashed form (SHA-256).

## Endpoints (Planned)

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/telemetry` | Batch of sensor readings |
| `GET` | `/api/profile` | Current automation profile for the device |
| `POST` | `/api/heartbeat` | Device heartbeat check |

## Telemetry Payload

```json
{
  "ts": "2026-10-03T18:00:00Z",
  "readings": [
    {
      "temperature_c": 21.4,
      "humidity_pct": 55,
      "soil_moisture_pct": 42,
      "light_lux": 12000
    }
  ]
}
```

## Errors

| Code | Meaning |
| --- | --- |
| `401` | Invalid or unknown device key |
| `400` | Malformed payload |
| `429` | Rate limit exceeded |
