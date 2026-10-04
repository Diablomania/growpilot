#!/usr/bin/env node
/**
 * Connection check for the external Supabase project.
 *
 * Usage: node scripts/check-supabase.mjs
 *
 * Verifies:
 *  1. REST endpoint reachability with the anon key
 *  2. A supabase-js query with the service-role key
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, "..", ".env");

/** Minimal .env parser: KEY=VALUE lines, # comments. */
function loadEnvFile(path) {
  const env = {};
  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    env[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
  }
  return env;
}

const env = loadEnvFile(envPath);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  console.error(
    "Missing keys in .env — check NEXT_PUBLIC_SUPABASE_URL, " +
      "NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY",
  );
  process.exit(1);
}

console.log(`Supabase URL: ${url}\n`);

// 1) OpenAPI schema endpoint (service-role key — required for this endpoint)
console.log("1) OpenAPI schema endpoint (service-role key)...");
try {
  const res = await fetch(`${url}/rest/v1/`, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
  });
  const body = await res.text();
  console.log(`   HTTP ${res.status}`);
  if (res.ok) {
    const spec = JSON.parse(body);
    const tableEndpoints = Object.keys(spec.paths ?? {}).filter((p) =>
      p.startsWith("/"),
    ).length;
    console.log(
      `   OK: connected. OpenAPI schema returned (${tableEndpoints} table endpoints).`,
    );
  } else {
    console.log(`   FAIL: unexpected response: ${body.slice(0, 300)}`);
    process.exit(1);
  }
} catch (err) {
  console.log(`   FAIL: network error: ${err.message}`);
  process.exit(1);
}

// 2) Anon key auth check against a table endpoint
console.log("\n2) Anon key auth (table endpoint)...");
try {
  const res = await fetch(`${url}/rest/v1/telemetry?select=*&limit=1`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      Accept: "application/json",
    },
  });
  const body = await res.text();
  console.log(`   HTTP ${res.status}`);
  if (res.ok) {
    console.log("   OK: anon key accepted, table `telemetry` is readable.");
  } else if (res.status === 404) {
    console.log(
      "   OK: anon key accepted, but table `telemetry` does not exist yet.",
    );
  } else {
    console.log(`   FAIL: ${body.slice(0, 300)}`);
    process.exit(1);
  }
} catch (err) {
  console.log(`   FAIL: network error: ${err.message}`);
  process.exit(1);
}

// 3) supabase-js query (service-role key)
console.log("\n3) supabase-js query (service-role key)...");
const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false },
});
const { error } = await supabase
  .from("telemetry")
  .select("*", { count: "exact", head: true });

if (!error) {
  console.log("   OK: query succeeded — table `telemetry` exists and is readable.");
} else if (/relation|does not exist|schema cache|could not find/i.test(error.message)) {
  console.log(
    `   OK: auth works, but table \`telemetry\` does not exist yet: ${error.message}`,
  );
} else {
  console.log(`   FAIL: query error: [${error.code}] ${error.message}`);
  process.exit(1);
}

console.log("\nConnection check complete.");
