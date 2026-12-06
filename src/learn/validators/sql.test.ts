import { describe, expect, it } from "vitest";
import { validateSqlLesson } from "./sql";

describe("validateSqlLesson", () => {
  it("derives FROM and selected columns from the answer", () => {
    const result = validateSqlLesson(
      "SELECT email FROM users",
      "SELECT email FROM users",
      null
    );
    expect(result.pass).toBe(true);
  });

  it("fails when the student query does not parse", () => {
    const result = validateSqlLesson("SELECT FROM", "SELECT email FROM users", null);
    expect(result.pass).toBe(false);
    expect(result.items[0]?.label).toBe("Parse");
  });

  it("uses an explicit check instead of the derived one", () => {
    const result = validateSqlLesson(
      "SELECT p.id FROM posts p JOIN users u ON u.id = p.user_id",
      "SELECT email FROM users",
      { must_from: "posts", must_join_to: "users", must_select_columns: ["id"] }
    );
    expect(result.pass).toBe(true);
  });

  it("rejects a disallowed GROUP BY", () => {
    const result = validateSqlLesson(
      "SELECT id FROM users GROUP BY id",
      "SELECT id FROM users",
      { disallow: ["groupBy"] }
    );
    expect(result.pass).toBe(false);
    expect(result.items.some((item) => item.label === "Not: groupBy" && !item.ok)).toBe(
      true
    );
  });
});
