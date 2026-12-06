import { describe, expect, it } from "vitest";
import type { Schema } from "@/model/schema";
import { newEmptyQueryModel } from "@/model/query";
import { parseJsonSchemaWithQueries } from "@/parsers/jsonSchema";
import { toExtendedSchemaJsonString } from "./schemaFileJson";

const schema: Schema = {
  name: "app",
  tables: [
    {
      name: "users",
      rowCount: 8,
      columns: [
        {
          name: "id",
          type: "integer",
          primaryKey: true,
          nullable: false,
          indexed: true,
        },
      ],
    },
  ],
};

describe("toExtendedSchemaJsonString", () => {
  it("round-trips through the JSON parser", () => {
    const text = toExtendedSchemaJsonString(schema, {
      includeQueries: false,
      savedQueries: [],
    });
    const parsed = parseJsonSchemaWithQueries(text);
    expect(parsed.schema).toEqual(schema);
    expect(parsed.queries).toEqual([]);
  });

  it("embeds saved queries only when includeQueries is set", () => {
    const query = newEmptyQueryModel({ name: "Kept" });
    const skipped = JSON.parse(
      toExtendedSchemaJsonString(schema, { includeQueries: false, savedQueries: [query] })
    );
    expect(skipped.queries).toBeUndefined();
    const included = parseJsonSchemaWithQueries(
      toExtendedSchemaJsonString(schema, { includeQueries: true, savedQueries: [query] })
    );
    expect(included.queries).toHaveLength(1);
    expect(included.queries[0]?.name).toBe("Kept");
  });
});
