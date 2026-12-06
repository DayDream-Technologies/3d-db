import { describe, expect, it } from "vitest";
import type { Schema, Table } from "@/model/schema";
import { parseJsonSchema } from "@/parsers/jsonSchema";
import { parseSqlSchema } from "@/parsers/sqlSchema";
import { BLOG_JSON, BLOG_SQL } from "@/test/blog";
import { diffSchema, hasSchemaChanges } from "./schemaDiff";

function table(name: string, extra?: Partial<Table>): Table {
  return {
    name,
    columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
    ...extra,
  };
}

function schema(tables: Table[], name = "s"): Schema {
  return { name, tables };
}

describe("diffSchema", () => {
  it("treats a missing baseline as every table being new", () => {
    const after = schema([table("users")]);
    const diff = diffSchema(null, after);
    expect(diff.baselineMissing).toBe(true);
    expect(diff.newTables.map((t) => t.name)).toEqual(["users"]);
    expect(hasSchemaChanges(diff)).toBe(true);
  });

  it("reports added, removed, and unchanged tables", () => {
    const diff = diffSchema(
      schema([table("users"), table("gone")]),
      schema([table("users"), table("fresh")])
    );
    expect(diff.newTables.map((t) => t.name)).toEqual(["fresh"]);
    expect(diff.deletedTables.map((t) => t.name)).toEqual(["gone"]);
    expect(diff.unchangedTables.map((t) => t.name)).toEqual(["users"]);
    expect(diff.modifiedTables).toHaveLength(0);
  });

  it("ignores type case and treats omitted nullable as nullable", () => {
    const before = schema([
      table("users", {
        columns: [
          { name: "id", type: "INTEGER", primaryKey: true, nullable: false },
          { name: "email", type: "TEXT", nullable: true },
        ],
      }),
    ]);
    const after = schema([
      table("users", {
        columns: [
          { name: "id", type: "integer", primaryKey: true, nullable: false },
          { name: "email", type: "text" },
        ],
      }),
    ]);
    const diff = diffSchema(before, after);
    expect(diff.modifiedTables).toHaveLength(0);
    expect(hasSchemaChanges(diff)).toBe(false);
  });

  it("flags a real type, nullability, key, index, or foreign-key change", () => {
    const before = schema([
      table("posts", {
        columns: [
          { name: "id", type: "integer", primaryKey: true, nullable: false },
          { name: "user_id", type: "integer", nullable: false, indexed: true },
        ],
      }),
    ]);
    const after = schema([
      table("posts", {
        columns: [
          { name: "id", type: "bigint", nullable: true },
          {
            name: "user_id",
            type: "integer",
            nullable: true,
            indexed: false,
            foreignKey: { table: "users", column: "id" },
          },
        ],
      }),
    ]);
    const changes = diffSchema(before, after).modifiedTables[0]?.columnDiffs;
    const byName = Object.fromEntries(
      (changes ?? [])
        .filter((c) => c.kind === "modified")
        .map((c) => [c.name, c.changes.map((ch) => ch.kind)])
    );
    expect(byName.id).toEqual(["type", "nullable", "primaryKey"]);
    expect(byName.user_id).toEqual(["nullable", "indexed", "foreignKey"]);
  });

  it("reports added and removed columns", () => {
    const diff = diffSchema(
      schema([table("users")]),
      schema([
        table("users", {
          columns: [{ name: "email", type: "text", nullable: false }],
        }),
      ])
    );
    expect(diff.modifiedTables[0]?.columnDiffs.map((c) => c.kind)).toEqual([
      "added",
      "removed",
    ]);
  });

  it("does not treat a row-count-only change as a column modification", () => {
    const diff = diffSchema(
      schema([table("users", { rowCount: 1 })]),
      schema([table("users", { rowCount: 9 })])
    );
    expect(diff.modifiedTables).toHaveLength(0);
    expect(diff.unchangedTables).toHaveLength(1);
    expect(hasSchemaChanges(diff)).toBe(false);
  });

  it("matches a lowercase JSON proposal to a DDL load except for a new table", () => {
    const loaded = parseSqlSchema(BLOG_SQL);
    const proposed = parseJsonSchema(
      JSON.stringify({
        ...BLOG_JSON,
        tables: [
          ...BLOG_JSON.tables,
          {
            name: "notifications",
            columns: [
              { name: "id", type: "integer", primaryKey: true, nullable: false },
              { name: "message", type: "text", nullable: false },
            ],
          },
        ],
      })
    );
    const diff = diffSchema(loaded, proposed);
    expect(diff.newTables.map((t) => t.name)).toEqual(["notifications"]);
    expect(diff.modifiedTables).toHaveLength(0);
    expect(diff.deletedTables).toHaveLength(0);
  });
});
