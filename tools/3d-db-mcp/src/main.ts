#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import pg from "pg";
import { INTROSPECT_POSTGRES_JSON_SQL } from "./introspectSql.js";
import {
  applyJsonDiff,
  baseUrl,
  getPendingDdl,
  getSchemaText,
  postResolveDdl,
  postSchemaJson,
} from "./bridgeClient.js";

const { Client } = pg;

const server = new McpServer({ name: "3d-db", version: "0.0.1" });

const bridgeHint = `Bridge base URL: ${baseUrl()}`;

server.registerTool(
  "get_schema",
  {
    title: "get_schema",
    description: `Get the last schema JSON from the 3d-db local bridge. ${bridgeHint} — GET /schema`,
    inputSchema: z.object({}),
  },
  async () => {
    const text = await getSchemaText();
    return { content: [{ type: "text" as const, text }] };
  }
);

server.registerTool(
  "set_schema",
  {
    title: "set_schema",
    description:
      "Push a full schema JSON snapshot to the 3d-db bridge (replaces the in-memory + optional mirror).",
    inputSchema: z.object({
      schema: z.unknown().describe("Full 3d-db JSON object — see SCHEMA_FORMAT.md"),
    }),
  },
  async ({ schema }) => {
    const r = await postSchemaJson(JSON.stringify(schema));
    return {
      content: [
        { type: "text" as const, text: JSON.stringify(r, null, 2) },
      ],
    };
  }
);

const applyZ = z.object({
  added_tables: z.array(z.unknown()).optional(),
  dropped_tables: z.array(z.string()).optional(),
  altered_tables: z
    .array(
      z.object({
        name: z.string(),
        table: z.unknown(),
      })
    )
    .optional(),
});

server.registerTool(
  "apply_diff",
  {
    title: "apply_diff",
    description:
      "Fetch current schema, merge in tables to add / drop / replace by name, then push the result.",
    inputSchema: applyZ,
  },
  async (args: z.infer<typeof applyZ>) => {
    const currentText = await getSchemaText();
    const current = JSON.parse(currentText) as { name?: string; tables: unknown[] };
    const next = applyJsonDiff(current, args);
    const r = await postSchemaJson(JSON.stringify(next));
    return {
      content: [
        {
          type: "text" as const,
          text: `Merged and pushed. Bridge response: ${JSON.stringify(r, null, 2)}`,
        },
      ],
    };
  }
);

server.registerTool(
  "get_pending_ddl",
  {
    title: "get_pending_ddl",
    description: "List DDL requests the viewer has queued (GET /pending-ddl).",
    inputSchema: z.object({}),
  },
  async () => {
    const p = await getPendingDdl();
    return { content: [{ type: "text" as const, text: JSON.stringify(p, null, 2) }] };
  }
);

server.registerTool(
  "resolve_ddl",
  {
    title: "resolve_ddl",
    description: "Mark a pending DDL id as done after running SQL in the real DB (POST /resolve-ddl).",
    inputSchema: z.object({
      id: z.string(),
      ok: z.boolean().optional(),
    }),
  },
  async ({ id, ok }) => {
    const okB = ok ?? true;
    await postResolveDdl(id, okB);
    return {
      content: [
        { type: "text" as const, text: JSON.stringify({ ok: true, id }) },
      ],
    };
  }
);

const connZ = z.object({
  connectionString: z
    .string()
    .describe("Postgres URL (e.g. Supabase pooler / direct connection)"),
});

server.registerTool(
  "introspect_supabase",
  {
    title: "introspect_supabase",
    description:
      "Run the standard public-schema JSON introspection (same as public/docs/IMPORT_SUPABASE.md). " +
      "Not Supabase-REST—uses Postgres wire protocol. Good for any Postgres including Supabase.",
    inputSchema: connZ,
  },
  async ({ connectionString }) => {
    const client = new Client({ connectionString });
    await client.connect();
    try {
      const { rows } = await client.query<{
        out_json: string;
      }>(INTROSPECT_POSTGRES_JSON_SQL);
      const line = rows[0]?.out_json;
      if (line == null) throw new Error("No result row");
      return { content: [{ type: "text" as const, text: line.trim() }] };
    } finally {
      await client.end();
    }
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
