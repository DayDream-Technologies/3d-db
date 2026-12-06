import { describe, expect, it } from "vitest";
import type { Schema } from "@/model/schema";
import { asSchemaCheck, asSqlCheck } from "../types";
import { validateSchemaLesson } from "./schema";

const schema: Schema = {
  name: "s",
  tables: [
    {
      name: "Users",
      columns: [{ name: "id", type: "Integer", primaryKey: true, nullable: false }],
    },
    {
      name: "posts",
      columns: [
        {
          name: "user_id",
          type: "integer",
          nullable: false,
          indexed: true,
          foreignKey: { table: "users", column: "id" },
        },
      ],
    },
  ],
};

describe("validateSchemaLesson", () => {
  it("passes a case-insensitive match", () => {
    const result = validateSchemaLesson(schema, {
      min_table_count: 2,
      table_must_exist: ["users"],
      columns_by_table: {
        users: [{ name: "ID", primaryKey: true, notNull: true, type_like: "int" }],
        posts: [
          {
            name: "user_id",
            foreignKey: { table: "Users", column: "ID" },
            indexed: true,
          },
        ],
      },
      relationships_must_include: [
        { fromTable: "POSTS", fromColumn: "user_id", toTable: "users", toColumn: "id" },
      ],
    });
    expect(result.pass).toBe(true);
  });

  it("fails when a required table, column, or relationship is missing", () => {
    const result = validateSchemaLesson(schema, {
      table_must_exist: ["comments"],
      columns_by_table: { comments: [{ name: "id" }] },
      relationships_must_include: [
        { fromTable: "posts", fromColumn: "id", toTable: "users", toColumn: "id" },
      ],
    });
    expect(result.pass).toBe(false);
    expect(result.items.every((item) => item.ok)).toBe(false);
  });

  it("passes when the step has no checks", () => {
    expect(validateSchemaLesson(schema, {}).pass).toBe(true);
  });
});

describe("check kind guards", () => {
  it("keeps a schema check out of the SQL checker", () => {
    const spec = { table_must_exist: ["users"] };
    expect(asSqlCheck(spec)).toBeNull();
    expect(asSchemaCheck(spec)).toEqual(spec);
    expect(asSchemaCheck({ must_from: "users" })).toBeNull();
  });
});
