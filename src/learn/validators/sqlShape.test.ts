import { describe, expect, it } from "vitest";
import { newEmptyQueryModel } from "@/model/query";
import { queryShape } from "./sqlShape";

describe("queryShape", () => {
  it("summarizes joins, aggregates, and a subquery in FROM", () => {
    const inner = newEmptyQueryModel();
    const q = newEmptyQueryModel();
    q.distinct = true;
    q.select = [{ k: "agg", fn: "COUNT", arg: { k: "col", column: "*" }, alias: "n" }];
    q.from = { kind: "subquery", query: inner, alias: "src" };
    q.joins = [{ kind: "INNER", from: { kind: "table", name: "users" } }];
    q.groupBy = ["src.id"];
    q.having = {
      t: "cond",
      left: { k: "col", column: "n" },
      op: "=",
      right: { k: "num", v: 1 },
    };
    q.limit = 5;
    q.ctes = [{ name: "recent", query: inner }];
    q.unions = [{ kind: "UNION", query: inner }];

    expect(queryShape(q)).toMatchObject({
      fromTable: null,
      joinTables: ["users"],
      hasStar: false,
      hasGroupBy: true,
      hasHaving: true,
      hasDistinct: true,
      hasLimit: true,
      cteNames: ["recent"],
      hasUnion: true,
      hasSubqueryInFrom: true,
      hasAggregate: true,
    });
  });
});
