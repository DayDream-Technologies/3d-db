import { describe, expect, it } from "vitest";
import { cloneQueryModel, newEmptyQueryModel, normalizeQueryModel } from "./query";

describe("query model", () => {
  it("starts from users and selects id", () => {
    const q = newEmptyQueryModel({ name: "Untitled" });
    expect(q.name).toBe("Untitled");
    expect(q.from).toEqual({ kind: "table", name: "users", alias: "u" });
    expect(q.select).toEqual([
      { k: "col", table: undefined, column: "id", alias: undefined },
    ]);
    expect(q.id).toMatch(/[0-9a-f-]{8,}/i);
  });

  it("clones with a new id and the requested name", () => {
    const q = newEmptyQueryModel({ name: "Original" });
    const copy = cloneQueryModel(q, "Original (copy)");
    expect(copy.name).toBe("Original (copy)");
    expect(copy.id).not.toBe(q.id);
    expect(copy.from).toEqual(q.from);
  });

  it("fills arrays missing from an older saved query", () => {
    const q = newEmptyQueryModel();
    const legacy = { ...q, ctes: undefined, joins: undefined, select: [] };
    const normalized = normalizeQueryModel(legacy as unknown as typeof q);
    expect(normalized.ctes).toEqual([]);
    expect(normalized.joins).toEqual([]);
    expect(normalized.select).toEqual([{ k: "col", column: "id" }]);
  });
});