import { describe, expect, it } from "vitest";
import type { Schema } from "@/model/schema";
import { newEmptyQueryModel } from "@/model/query";
import { toAgentJson } from "./toAgentJson";

const schema: Schema = {
  name: "app",
  tables: [
    {
      name: "posts",
      columns: [
        { name: "title", type: "text" },
        {
          name: "user_id",
          type: "integer",
          nullable: false,
          foreignKey: { table: "users", column: "id" },
        },
      ],
    },
    {
      name: "users",
      columns: [{ name: "id", type: "INTEGER", primaryKey: true, nullable: false }],
    },
  ],
};

describe("toAgentJson", () => {
  it("sorts tables and columns and keeps primary keys not null", () => {
    const payload = JSON.parse(toAgentJson(schema, [], "posts"));
    expect(payload.version).toBe(1);
    expect(payload.selection).toEqual({ selectedTable: "posts" });
    expect(payload.schema.tables.map((t: { name: string }) => t.name)).toEqual([
      "posts",
      "users",
    ]);
    const users = payload.schema.tables[1];
    expect(users.columns[0]).toMatchObject({
      name: "id",
      type: "INTEGER",
      primaryKey: true,
      nullable: false,
      indexed: false,
      foreignKey: null,
    });
    expect(payload.schema.relationships).toEqual([
      {
        fromTable: "posts",
        fromColumn: "user_id",
        toTable: "users",
        toColumn: "id",
      },
    ]);
  });

  it("omits queries unless they are requested and present", () => {
    const query = newEmptyQueryModel({ name: "One" });
    const without = JSON.parse(toAgentJson(schema, [], null, { includeQueries: true }));
    expect(without.queries).toBeUndefined();
    const withQueries = JSON.parse(
      toAgentJson(schema, [], null, { includeQueries: true, savedQueries: [query] })
    );
    expect(withQueries.queries[0].name).toBe("One");
    expect(withQueries.queries[0].sql).toContain("SELECT");
  });
});
