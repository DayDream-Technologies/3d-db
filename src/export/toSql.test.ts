import { describe, expect, it } from "vitest";
import type { Schema } from "@/model/schema";
import { dialectLabel, toSql } from "./toSql";

function users(type = "integer"): Schema {
  return {
    name: "app",
    tables: [
      {
        name: "users",
        rowCount: 2,
        columns: [
          { name: "id", type, primaryKey: true, nullable: false },
          {
            name: "email",
            type: "text",
            nullable: false,
            indexed: true,
          },
        ],
      },
    ],
  };
}

describe("toSql", () => {
  it("names the dialect", () => {
    expect(dialectLabel("postgres")).toBe("PostgreSQL");
    expect(dialectLabel("mysql")).toBe("MySQL / MariaDB");
    expect(dialectLabel("ansi")).toBe("ANSI / generic SQL");
  });

  it("creates quoted postgres tables, indexes, and a row-count comment", () => {
    const { sql, diff } = toSql(null, users(), "postgres");
    expect(diff.baselineMissing).toBe(true);
    expect(sql).toContain('CREATE TABLE "users"');
    expect(sql).toContain('"id" integer NOT NULL');
    expect(sql).toContain('CONSTRAINT "users_pkey" PRIMARY KEY ("id")');
    expect(sql).toContain('CREATE INDEX "idx_users_email" ON "users" ("email");');
    expect(sql).toContain("users: ~2 rows");
  });

  it("maps postgres types when exporting MySQL", () => {
    const schema: Schema = {
      name: "app",
      tables: [
        {
          name: "events",
          columns: [
            { name: "id", type: "serial", primaryKey: true },
            { name: "at", type: "timestamptz" },
            { name: "ok", type: "boolean" },
          ],
        },
      ],
    };
    const { sql } = toSql(null, schema, "mysql", { includeRowCountHints: false });
    expect(sql).toContain("`id` INT AUTO_INCREMENT NOT NULL");
    expect(sql).toContain("`at` TIMESTAMP");
    expect(sql).toContain("`ok` TINYINT(1)");
  });

  it("does not emit SQL when only the type case differs", () => {
    const { sql } = toSql(users("INTEGER"), users("integer"), "postgres");
    expect(sql).toContain("No schema changes detected since import.");
    expect(sql).not.toContain("ALTER TABLE");
  });

  it("emits ALTER for a nullability change and DROP when requested", () => {
    const before = users();
    const after: Schema = {
      name: "app",
      tables: [
        {
          name: "users",
          columns: [{ name: "id", type: "integer", primaryKey: true, nullable: true }],
        },
      ],
    };
    const changed = toSql(before, after, "postgres");
    expect(changed.sql).toContain('ALTER COLUMN "id" DROP NOT NULL');
    const dropped = toSql(before, { name: "app", tables: [] }, "postgres", {
      includeDrops: true,
    });
    expect(dropped.sql).toContain('DROP TABLE "users";');
  });

  it("omits DROP TABLE unless includeDrops is set", () => {
    const { sql } = toSql(users(), { name: "app", tables: [] }, "postgres");
    expect(sql).toContain("DROP TABLE omitted");
    expect(sql).not.toContain('DROP TABLE "users"');
  });
});
