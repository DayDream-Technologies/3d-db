import { describe, expect, it } from "vitest";
import type { Schema } from "@/model/schema";
import { parseSelectQuery } from "./queryHighlight";

const schema: Schema = {
  name: "blog",
  tables: [
    { name: "users", columns: [{ name: "id", type: "integer" }] },
    { name: "posts", columns: [{ name: "id", type: "integer" }] },
    { name: "comments", columns: [{ name: "id", type: "integer" }] },
  ],
};

describe("parseSelectQuery", () => {
  it("finds the joined tables from a SELECT", () => {
    const result = parseSelectQuery(
      `SELECT p.id, u.email
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.created_at > now() - interval '7 days'`,
      schema
    );
    expect(result.ok).toBe(true);
    expect(result.tables.sort()).toEqual(["posts", "users"]);
    expect(result.joins).toEqual([{ left: "posts", right: "users" }]);
  });

  it("ignores tables that are not in the schema", () => {
    const result = parseSelectQuery("SELECT * FROM missing", schema);
    expect(result.ok).toBe(true);
    expect(result.tables).toEqual([]);
  });

  it("rejects an empty query and a non-SELECT statement", () => {
    expect(parseSelectQuery("   ", schema)).toMatchObject({
      ok: false,
      error: "Empty query",
    });
    expect(parseSelectQuery("DELETE FROM users", schema).ok).toBe(false);
  });

  it("returns the parser error for SQL it cannot read", () => {
    const result = parseSelectQuery("SELECT FROM", schema);
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
    expect(result.tables).toEqual([]);
  });
});
