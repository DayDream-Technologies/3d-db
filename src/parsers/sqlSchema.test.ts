import { describe, expect, it } from "vitest";
import { parseSqlSchema } from "./sqlSchema";
import { BLOG_SQL } from "@/test/blog";

describe("parseSqlSchema", () => {
  it("lowercases types and treats primary keys as not null", () => {
    const schema = parseSqlSchema(BLOG_SQL);
    const users = schema.tables.find((t) => t.name === "users");
    expect(schema.name).toBe("SQL import");
    expect(users?.columns.map((c) => [c.name, c.type, c.nullable, !!c.primaryKey])).toEqual([
      ["id", "integer", false, true],
      ["email", "varchar(255)", false, false],
      ["display_name", "text", true, false],
      ["created_at", "timestamptz", false, false],
    ]);
  });

  it("keeps inline and composite foreign keys", () => {
    const schema = parseSqlSchema(BLOG_SQL);
    const posts = schema.tables.find((t) => t.name === "posts");
    const postTags = schema.tables.find((t) => t.name === "post_tags");
    expect(posts?.columns.find((c) => c.name === "user_id")?.foreignKey).toEqual({
      table: "users",
      column: "id",
    });
    expect(postTags?.columns.map((c) => [c.name, c.primaryKey, c.nullable, c.foreignKey])).toEqual([
      ["post_id", true, false, { table: "posts", column: "id" }],
      ["tag_id", true, false, { table: "tags", column: "id" }],
    ]);
  });

  it("ignores statements that are not CREATE TABLE", () => {
    const schema = parseSqlSchema(`
      CREATE INDEX idx_posts_user ON posts (user_id);
      CREATE TABLE only_one (id integer PRIMARY KEY);
    `);
    expect(schema.tables.map((t) => t.name)).toEqual(["only_one"]);
  });

  it("rejects SQL with no CREATE TABLE", () => {
    expect(() => parseSqlSchema("SELECT 1")).toThrow(/No CREATE TABLE/);
  });
});
