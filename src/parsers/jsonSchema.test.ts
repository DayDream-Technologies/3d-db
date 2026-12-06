import { describe, expect, it } from "vitest";
import { newEmptyQueryModel } from "@/model/query";
import { parseJsonSchema, parseJsonSchemaWithQueries } from "./jsonSchema";

const raw = JSON.stringify({
  name: "demo",
  tables: [
    {
      name: "users",
      rowCount: 3,
      columns: [
        { name: "id", type: "integer", primaryKey: true, nullable: false },
        {
          name: "org_id",
          type: "integer",
          foreignKey: { table: "orgs", column: "id" },
          indexed: true,
        },
      ],
    },
  ],
});

describe("parseJsonSchema", () => {
  it("keeps keys, foreign keys, indexes, and row counts", () => {
    const schema = parseJsonSchema(raw);
    expect(schema.name).toBe("demo");
    expect(schema.tables[0]?.rowCount).toBe(3);
    expect(schema.tables[0]?.columns[1]).toMatchObject({
      name: "org_id",
      indexed: true,
      foreignKey: { table: "orgs", column: "id" },
    });
  });

  it("defaults a missing type and schema name", () => {
    const schema = parseJsonSchema(
      JSON.stringify({ tables: [{ name: "t", columns: [{ name: "id" }] }] })
    );
    expect(schema.name).toBe("Imported schema");
    expect(schema.tables[0]?.columns[0]?.type).toBe("unknown");
  });

  it("rejects invalid JSON, a non-object root, and a missing tables array", () => {
    expect(() => parseJsonSchema("{")).toThrow("Invalid JSON");
    expect(() => parseJsonSchema("null")).toThrow("Root must be an object");
    expect(() => parseJsonSchema("[]")).toThrow('Missing "tables" array');
    expect(() => parseJsonSchema("{}")).toThrow('Missing "tables" array');
  });

  it("names the table or column that failed validation", () => {
    expect(() =>
      parseJsonSchema(JSON.stringify({ tables: [{ columns: [] }] }))
    ).toThrow("tables[0]: missing name");
    expect(() =>
      parseJsonSchema(JSON.stringify({ tables: [{ name: "t", columns: [{}] }] }))
    ).toThrow("tables[0].columns[0]: missing name");
  });
});

describe("parseJsonSchemaWithQueries", () => {
  it("returns only objects that look like a query model", () => {
    const query = newEmptyQueryModel({ name: "Saved" });
    const parsed = parseJsonSchemaWithQueries(
      JSON.stringify({
        tables: [{ name: "t", columns: [{ name: "id", type: "int" }] }],
        queries: [query, { name: "not a query" }, null],
      })
    );
    expect(parsed.queries).toHaveLength(1);
    expect(parsed.queries[0]?.name).toBe("Saved");
  });

  it("returns no queries when the field is missing or not an array", () => {
    expect(parseJsonSchemaWithQueries(raw).queries).toEqual([]);
    expect(
      parseJsonSchemaWithQueries(
        JSON.stringify({
          tables: [{ name: "t", columns: [{ name: "id", type: "int" }] }],
          queries: {},
        })
      ).queries
    ).toEqual([]);
  });
});
