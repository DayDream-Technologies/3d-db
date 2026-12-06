import { describe, expect, it } from "vitest";
import type { Schema } from "@/model/schema";
import { newEmptyQueryModel } from "@/model/query";
import { toMarkdown } from "./toMarkdown";

const schema: Schema = {
  name: "app",
  tables: [
    {
      name: "posts",
      columns: [
        {
          name: "user_id",
          type: "integer",
          nullable: false,
          foreignKey: { table: "users", column: "id" },
        },
      ],
    },
    {
      name: "users",
      rowCount: 4,
      columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
    },
  ],
};

describe("toMarkdown", () => {
  it("lists tables, keys, relationships, and an empty tip section", () => {
    const md = toMarkdown(schema, [], "users");
    expect(md).toContain("# Database schema: app");
    expect(md).toContain("- Selected table: `users`");
    expect(md).toContain("### `users` (4 rows)");
    expect(md).toContain("**id** (`integer`) _(PK, NOT NULL)_");
    expect(md).toContain("FK→`users.id`");
    expect(md).toContain("`posts.user_id` → `users.id`");
    expect(md).toContain("_No automated tips._");
  });

  it("includes saved query SQL when asked", () => {
    const query = newEmptyQueryModel({ name: "Emails" });
    const md = toMarkdown(schema, [], null, {
      includeQueries: true,
      savedQueries: [query],
    });
    expect(md).toContain("## Saved queries");
    expect(md).toContain("Emails");
    expect(md).toContain("SELECT");
  });
});
