const defaultBase = "http://127.0.0.1:4176";

export function baseUrl(): string {
  return (process.env.BRIDGE_URL ?? defaultBase).replace(/\/$/, "");
}

export async function getSchemaText(): Promise<string> {
  const u = new URL("/schema", baseUrl());
  const r = await fetch(u);
  if (!r.ok) throw new Error(`GET /schema: ${r.status} ${r.statusText}`);
  return r.text();
}

export async function postSchemaJson(
  body: string
): Promise<Record<string, unknown>> {
  const u = new URL("/schema", baseUrl());
  const r = await fetch(u, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`POST /schema: ${r.status} ${t}`);
  try {
    return JSON.parse(t) as Record<string, unknown>;
  } catch {
    return { ok: true, body: t };
  }
}

export async function getPendingDdl(): Promise<unknown> {
  const u = new URL("/pending-ddl", baseUrl());
  const r = await fetch(u);
  if (!r.ok) throw new Error(`GET /pending-ddl: ${r.status}`);
  return r.json() as Promise<unknown>;
}

export async function postResolveDdl(
  id: string,
  ok: boolean
): Promise<void> {
  const u = new URL("/resolve-ddl", baseUrl());
  const r = await fetch(u, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, ok }),
  });
  if (!r.ok) throw new Error(`POST /resolve-ddl: ${r.status} ${await r.text()}`);
}

type Json = Record<string, unknown>;

type ApplyDiff = {
  added_tables?: unknown[];
  dropped_tables?: string[];
  altered_tables?: { name: string; table?: unknown }[];
};

export function applyJsonDiff(
  current: { name?: string; tables: unknown[] },
  diff: ApplyDiff
): { name?: string; tables: unknown[] } {
  const tables: unknown[] = Array.isArray(current.tables)
    ? [...current.tables]
    : [];
  if (Array.isArray(diff.dropped_tables)) {
    for (const n of diff.dropped_tables) {
      const i = tables.findIndex(
        (t) =>
          t != null && typeof t === "object" && (t as Json).name === n
      );
      if (i >= 0) tables.splice(i, 1);
    }
  }
  if (Array.isArray(diff.added_tables)) {
    tables.push(...diff.added_tables);
  }
  if (Array.isArray(diff.altered_tables)) {
    for (const a of diff.altered_tables) {
      if (!a?.name || a.table === undefined) continue;
      const i = tables.findIndex(
        (t) =>
          t != null && typeof t === "object" && (t as Json).name === a.name
      );
      if (i >= 0) tables[i] = a.table;
    }
  }
  return { name: current.name, tables };
}
