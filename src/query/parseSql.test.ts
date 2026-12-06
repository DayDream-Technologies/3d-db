import { describe, expect, it } from "vitest";
import { generateSql } from "./generateSql";
import { parseSqlToModel } from "./parseSql";

describe("parseSqlToModel", () => {
  it("parses a join into a query model that generates SQL", () => {
    const parsed = parseSqlToModel(
      "SELECT p.id, u.email FROM posts p JOIN users u ON u.id = p.user_id WHERE p.title LIKE '%hi%'"
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.model.select.map((item) => item.k === "col" ? `${item.table}.${item.column}` : item.k)).toEqual([
      "p.id",
      "u.email",
    ]);
    expect(parsed.model.from).toMatchObject({ kind: "table", name: "posts" });
    expect(parsed.model.joins).toHaveLength(1);
    expect(parsed.model.joins[0]?.from).toMatchObject({ name: "users" });
    expect(generateSql(parsed.model)).toContain("JOIN users");
  });

  it("rejects empty input and statements that are not SELECT", () => {
    expect(parseSqlToModel("  ")).toEqual({ ok: false, reason: "Empty input" });
    expect(parseSqlToModel("INSERT INTO users (id) VALUES (1)").ok).toBe(false);
  });

  it("returns a reason when the SQL cannot be parsed", () => {
    const parsed = parseSqlToModel("SELECT FROM");
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.reason.length).toBeGreaterThan(0);
  });
});
