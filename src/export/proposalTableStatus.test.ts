import { describe, expect, it } from "vitest";
import type { Schema } from "@/model/schema";
import { diffSchema } from "./schemaDiff";
import { buildProposalTableStatusMap, newRelationshipIds } from "./proposalTableStatus";

function schema(rowCount?: number): Schema {
  return {
    name: "s",
    tables: [
      {
        name: "users",
        rowCount,
        columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
      },
    ],
  };
}

describe("buildProposalTableStatusMap", () => {
  it("marks a new table added and an identical table unchanged", () => {
    const baseline = schema(1);
    const proposal: Schema = {
      ...baseline,
      tables: [
        ...baseline.tables,
        {
          name: "notes",
          columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
        },
      ],
    };
    const status = buildProposalTableStatusMap(baseline, diffSchema(baseline, proposal));
    expect(status.get("notes")).toBe("added");
    expect(status.get("users")).toBe("unchanged");
  });

  it("marks a row-count-only change as modified", () => {
    const baseline = schema(1);
    const proposal = schema(50);
    const status = buildProposalTableStatusMap(baseline, diffSchema(baseline, proposal));
    expect(status.get("users")).toBe("modified");
  });

  it("marks a column change as modified", () => {
    const baseline = schema();
    const proposal: Schema = {
      name: "s",
      tables: [
        {
          name: "users",
          columns: [{ name: "id", type: "bigint", primaryKey: true, nullable: false }],
        },
      ],
    };
    const status = buildProposalTableStatusMap(baseline, diffSchema(baseline, proposal));
    expect(status.get("users")).toBe("modified");
  });
});

describe("newRelationshipIds", () => {
  it("returns foreign keys that are not on the baseline", () => {
    const baseline: Schema = {
      name: "s",
      tables: [
        {
          name: "users",
          columns: [{ name: "id", type: "integer", primaryKey: true }],
        },
      ],
    };
    const proposal: Schema = {
      name: "s",
      tables: [
        ...baseline.tables,
        {
          name: "posts",
          columns: [
            {
              name: "user_id",
              type: "integer",
              foreignKey: { table: "users", column: "id" },
            },
          ],
        },
      ],
    };
    expect([...newRelationshipIds(baseline, proposal)]).toEqual([
      "posts.user_id->users.id",
    ]);
    expect([...newRelationshipIds(null, proposal)]).toEqual(["posts.user_id->users.id"]);
  });
});
