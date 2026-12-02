// Checks every PostgREST embed used in the codebase against the live database.
// PostgREST only allows embedding across a foreign key; embeds that join through
// auth.users (client_members -> profiles) fail with PGRST200 and silently return null.
// Usage: npm run check:embeds
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

function envFrom(file) {
  try {
    const out = {};
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
      if (match) out[match[1]] = match[2].trim();
    }
    return out;
  } catch {
    return {};
  }
}

const local = {
  ...envFrom("apps/admin/.env.local"),
  ...envFrom(".env.local"),
};
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || local.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || local.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(2);
}

const files = [];
for (const root of ["apps", "packages"]) {
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      if (entry === "node_modules" || entry === ".next" || entry === "dist") continue;
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.tsx?$/.test(entry)) files.push(full);
    }
  };
  walk(root);
}

const probes = [];
for (const file of files) {
  const source = readFileSync(file, "utf8");
  const pattern = /\.from\(\s*["']([a-z_]+)["']\s*\)[\s\S]{0,400}?\.select\(\s*["']([^"']+)["']/g;
  for (const match of source.matchAll(pattern)) {
    if (!match[2].includes("(")) continue;
    probes.push({ file, table: match[1], select: match[2] });
  }
}

const seen = new Set();
const unique = probes.filter((probe) => {
  const id = `${probe.table}|${probe.select}`;
  if (seen.has(id)) return false;
  seen.add(id);
  return true;
});

const failures = [];
for (const probe of unique) {
  const query = `${url}/rest/v1/${probe.table}?select=${encodeURIComponent(probe.select)}&limit=0`;
  const response = await fetch(query, {
    headers: { apikey: key, authorization: `Bearer ${key}` },
  });
  const body = await response.text();
  const bad = !response.ok || body.includes("PGRST200");
  if (bad) failures.push({ ...probe, status: response.status, body: body.slice(0, 220) });
}

console.log(`Scanned ${files.length} files, ${unique.length} embeds.`);
for (const probe of unique) {
  const mark = failures.some((f) => f.table === probe.table && f.select === probe.select) ? "FAIL" : "ok  ";
  console.log(`${mark} ${probe.table} :: ${probe.select}  (${probe.file})`);
}

if (failures.length) {
  console.error(`\n${failures.length} broken embed(s):`);
  for (const failure of failures) {
    console.error(`- ${failure.file}\n  ${failure.table} :: ${failure.select}\n  ${failure.status} ${failure.body}`);
  }
  process.exit(1);
}
console.log("\nAll embeds resolve.");
