import { describe, expect, it } from "vitest";
import { newEmptyQueryModel, type QueryModel } from "@/model/query";
import { generateSql } from "./generateSql";

describe("generateSql", () => {
  it("renders select, from, join, where, and limit", () => {
    const q = newEmptyQueryModel({ name: "Recent" });
    q.select = [
      { k: "col", table: "p", column: "id" },
      { k: "col", table: "u", column: "email", alias: "user_email" },
    ];
    q.from = { kind: "table", name: "posts", alias: "p" };
    q.joins = [
      {
        kind: "LEFT",
        from: { kind: "table", name: "users", alias: "u" },
        on: {
          t: "group",
          op: "AND",
          children: [
            {
              t: "cond",
              left: { k: "col", table: "u", column: "id" },
              op: "=",
              right: { k: "col", table: "p", column: "user_id" },
            },
          ],
        },
      },
    ];
    q.where = {
      t: "cond",
      left: { k: "col", table: "p", column: "title" },
      op: "LIKE",
      right: { k: "str", v: "a'b" },
    };
    q.limit = 10;
    expect(generateSql(q)).toBe(
      "SELECT p.id, u.email AS user_email FROM posts AS p LEFT JOIN users AS u ON u.id = p.user_id WHERE p.title LIKE 'a''b' LIMIT 10"
    );
  });

  it("quotes identifiers that are not plain names", () => {
    const q = newEmptyQueryModel();
    q.select = [{ k: "col", column: "order id" }];
    q.from = { kind: "table", name: "user data" };
    expect(generateSql(q)).toContain('"order id"');
    expect(generateSql(q)).toContain('FROM "user data"');
  });

  it("renders WITH and UNION", () => {
    const arm = newEmptyQueryModel();
    arm.select = [{ k: "star" }];
    arm.from = { kind: "table", name: "archived" };
    const q: QueryModel = {
      ...newEmptyQueryModel(),
      select: [{ k: "agg", fn: "COUNT", arg: { k: "col", column: "*" }, alias: "n" }],
      from: { kind: "table", name: "live" },
      ctes: [{ name: "live", query: arm }],
      unions: [{ kind: "UNION ALL", query: arm }],
    };
    const sql = generateSql(q);
    expect(sql.startsWith("WITH live AS (")).toBe(true);
    expect(sql).toContain("COUNT(*) AS n");
    expect(sql).toContain("UNION ALL");
  });
});
