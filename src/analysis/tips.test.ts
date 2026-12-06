import { describe, expect, it } from "vitest";
import type { Schema } from "@/model/schema";
import { LEARN } from "@/resources/learnLinks";
import { analyzeTips } from "./tips";

function schema(tables: Schema["tables"]): Schema {
  return { name: "s", tables };
}

describe("analyzeTips", () => {
  it("reports a missing primary key and an isolated table", () => {
    const tips = analyzeTips(
      schema([
        { name: "notes", columns: [{ name: "body", type: "text", nullable: true }] },
        {
          name: "users",
          columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
        },
      ])
    );
    expect(tips.map((t) => t.id)).toContain("no-pk-notes");
    expect(tips.map((t) => t.id)).toContain("orphan-notes");
    expect(tips.find((t) => t.id === "no-pk-notes")?.severity).toBe("error");
    for (const tip of tips) {
      if (tip.learn) expect(LEARN[tip.learn]).toBeTruthy();
    }
  });

  it("warns about a wide table and an unindexed foreign-key target", () => {
    const columns = Array.from({ length: 26 }, (_, i) => ({
      name: `c${i}`,
      type: "text",
      nullable: false,
    }));
    const tips = analyzeTips(
      schema([
        {
          name: "users",
          columns: [
            { name: "id", type: "integer", primaryKey: true, nullable: false, indexed: false },
          ],
        },
        {
          name: "wide",
          columns: [
            ...columns,
            {
              name: "user_id",
              type: "integer",
              nullable: false,
              foreignKey: { table: "users", column: "id" },
            },
          ],
        },
      ])
    );
    expect(tips.map((t) => t.id)).toContain("wide-wide");
    expect(tips.map((t) => t.id)).toContain("idx-fk-wide-user_id");
  });

  it("flags a high-row table whose foreign key is not indexed", () => {
    const tips = analyzeTips(
      schema([
        {
          name: "users",
          rowCount: 10,
          columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
        },
        {
          name: "events",
          rowCount: 1_000_000,
          columns: [
            { name: "id", type: "integer", primaryKey: true, nullable: false },
            {
              name: "user_id",
              type: "integer",
              foreignKey: { table: "users", column: "id" },
            },
          ],
        },
      ])
    );
    const bloat = tips.find((t) => t.id === "bloat-events");
    expect(bloat?.severity).toBe("error");
  });

  it("stays quiet for a small schema that has keys and no row counts", () => {
    const tips = analyzeTips(
      schema([
        {
          name: "users",
          columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
        },
        {
          name: "posts",
          columns: [
            { name: "id", type: "integer", primaryKey: true, nullable: false },
            {
              name: "user_id",
              type: "integer",
              nullable: false,
              indexed: true,
              foreignKey: { table: "users", column: "id" },
            },
          ],
        },
      ])
    );
    expect(tips).toEqual([]);
  });
});
