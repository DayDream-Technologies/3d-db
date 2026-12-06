import { describe, expect, it } from "vitest";
import {
  getTable,
  inferRelationships,
  mergeRowCounts,
  type Schema,
} from "./schema";

const schema: Schema = {
  name: "s",
  tables: [
    {
      name: "users",
      rowCount: 1,
      columns: [{ name: "id", type: "integer", primaryKey: true }],
    },
    {
      name: "posts",
      columns: [
        {
          name: "user_id",
          type: "integer",
          foreignKey: { table: "users", column: "id" },
        },
      ],
    },
  ],
};

describe("schema helpers", () => {
  it("builds a stable relationship id from each foreign key", () => {
    expect(inferRelationships(schema)).toEqual([
      {
        id: "posts.user_id->users.id",
        fromTable: "posts",
        fromColumn: "user_id",
        toTable: "users",
        toColumn: "id",
      },
    ]);
  });

  it("finds a table by name", () => {
    expect(getTable(schema, "posts")?.name).toBe("posts");
    expect(getTable(schema, "missing")).toBeUndefined();
  });

  it("overrides only the row counts that were provided", () => {
    const merged = mergeRowCounts(schema, { posts: 12, users: undefined });
    expect(merged.tables.find((t) => t.name === "posts")?.rowCount).toBe(12);
    expect(merged.tables.find((t) => t.name === "users")?.rowCount).toBe(1);
  });
});
