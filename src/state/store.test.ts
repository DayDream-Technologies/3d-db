import { beforeEach, describe, expect, it } from "vitest";
import { newEmptyQueryModel } from "@/model/query";
import { BLOG_SQL } from "@/test/blog";
import { useAppStore } from "./store";

function resetStore() {
  localStorage.clear();
  const fresh = newEmptyQueryModel({ name: "Untitled" });
  useAppStore.setState({
    rawSchema: null,
    importedSchema: null,
    schema: null,
    layout: {},
    rowCountOverrides: {},
    selectedTable: null,
    hoveredKey: null,
    sidebarTab: "import",
    importMode: "json",
    importText: "",
    layoutSeed: 42,
    queryText: "SELECT id FROM users",
    queryHighlight: null,
    tips: [],
    showKeys: true,
    schemaDirty: false,
    proposalSchema: null,
    proposalMeta: null,
    liveMode: "off",
    liveUrl: "/samples/live.json",
    liveIntervalMs: 2000,
    liveBridgeBase: "http://127.0.0.1:4176",
    builderModel: fresh,
    activeQueryId: null,
    savedQueries: [],
    includeQueriesInExport: true,
    practiceProgress: {},
    practiceAnswers: {},
  });
}

const usersJson = JSON.stringify({
  name: "blog",
  tables: [
    {
      name: "users",
      rowCount: 2,
      columns: [
        { name: "id", type: "integer", primaryKey: true, nullable: false },
        { name: "email", type: "text", nullable: true },
      ],
    },
  ],
});

describe("useAppStore import and proposals", () => {
  beforeEach(resetStore);

  it("loads SQL into the accepted schema and opens Tips", () => {
    useAppStore.setState({ importMode: "sql", importText: BLOG_SQL });
    useAppStore.getState().applyImport();
    const state = useAppStore.getState();
    expect(state.schema?.tables.map((t) => t.name)).toEqual([
      "users",
      "posts",
      "post_tags",
      "tags",
    ]);
    expect(state.rawSchema?.tables[0]?.columns[0]).toMatchObject({
      name: "id",
      type: "integer",
      nullable: false,
      primaryKey: true,
    });
    expect(state.sidebarTab).toBe("tips");
    expect(state.proposalSchema).toBeNull();
  });

  it("previews a proposal without replacing the accepted schema", () => {
    useAppStore.setState({ importMode: "json", importText: usersJson });
    useAppStore.getState().applyImport();
    const proposal = JSON.stringify({
      name: "blog + notifications",
      tables: [
        ...JSON.parse(usersJson).tables,
        {
          name: "notifications",
          columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
        },
      ],
    });
    useAppStore.getState().applyProposalPreviewFromText(proposal, {
      source: "mcp",
      receivedAt: "2026-12-05T00:00:00.000Z",
    });
    const previewing = useAppStore.getState();
    expect(previewing.rawSchema?.tables.map((t) => t.name)).toEqual(["users"]);
    expect(previewing.proposalSchema?.tables.map((t) => t.name)).toEqual([
      "users",
      "notifications",
    ]);
    expect(previewing.schema?.tables.map((t) => t.name)).toContain("notifications");
    expect(previewing.sidebarTab).toBe("agent");
    expect(previewing.proposalMeta?.source).toBe("mcp");

    previewing.setRowCount("users", 99);
    expect(useAppStore.getState().schema?.tables[0]?.rowCount).toBe(2);

    useAppStore.getState().dismissProposal();
    expect(useAppStore.getState().proposalSchema).toBeNull();
    expect(useAppStore.getState().schema?.tables.map((t) => t.name)).toEqual(["users"]);
  });

  it("accepts a proposal as the new baseline", () => {
    useAppStore.setState({ importMode: "json", importText: usersJson });
    useAppStore.getState().applyImport();
    useAppStore.getState().applyProposalPreviewFromText(
      JSON.stringify({
        name: "next",
        tables: [
          {
            name: "only",
            columns: [{ name: "id", type: "integer", primaryKey: true, nullable: false }],
          },
        ],
      })
    );
    useAppStore.getState().acceptProposal();
    const state = useAppStore.getState();
    expect(state.proposalSchema).toBeNull();
    expect(state.rawSchema?.name).toBe("next");
    expect(state.schema?.tables.map((t) => t.name)).toEqual(["only"]);
    expect(state.schemaDirty).toBe(false);
  });
});

describe("useAppStore schema editing", () => {
  beforeEach(() => {
    resetStore();
    useAppStore.setState({ importMode: "json", importText: usersJson });
    useAppStore.getState().applyImport();
  });

  it("creates, renames, and deletes tables, and retargets foreign keys", () => {
    expect(useAppStore.getState().createTable("")).toMatchObject({ ok: false });
    expect(useAppStore.getState().createTable("1bad")).toMatchObject({ ok: false });
    expect(useAppStore.getState().createTable("posts").ok).toBe(true);
    expect(useAppStore.getState().createTable("posts").ok).toBe(false);

    useAppStore.getState().addColumn("posts", {
      name: "user_id",
      type: "integer",
      nullable: false,
      foreignKey: { table: "users", column: "id" },
    });
    expect(useAppStore.getState().renameTable("users", "accounts").ok).toBe(true);
    const posts = useAppStore.getState().schema?.tables.find((t) => t.name === "posts");
    expect(posts?.columns.find((c) => c.name === "user_id")?.foreignKey?.table).toBe(
      "accounts"
    );

    useAppStore.getState().deleteTable("accounts");
    const after = useAppStore.getState().schema?.tables.find((t) => t.name === "posts");
    expect(after?.columns.find((c) => c.name === "user_id")?.foreignKey).toBeUndefined();
    expect(useAppStore.getState().schemaDirty).toBe(true);
  });

  it("adds, renames, and deletes columns, and moves foreign keys that point at them", () => {
    useAppStore.getState().createTable("posts");
    useAppStore.getState().addColumn("posts", {
      name: "user_id",
      foreignKey: { table: "users", column: "id" },
    });
    expect(
      useAppStore.getState().updateColumn("users", "id", { name: "user_id" }).ok
    ).toBe(true);
    const posts = useAppStore.getState().schema?.tables.find((t) => t.name === "posts");
    expect(posts?.columns.find((c) => c.name === "user_id")?.foreignKey).toEqual({
      table: "users",
      column: "user_id",
    });
    useAppStore.getState().deleteColumn("users", "user_id");
    expect(
      useAppStore.getState().schema?.tables.find((t) => t.name === "posts")?.columns.find(
        (c) => c.name === "user_id"
      )?.foreignKey
    ).toBeUndefined();
  });

  it("sets a foreign key and a row-count override on the accepted schema", () => {
    useAppStore.getState().setForeignKey("users", "email", {
      table: "users",
      column: "id",
    });
    expect(
      useAppStore.getState().schema?.tables[0]?.columns.find((c) => c.name === "email")
        ?.foreignKey
    ).toEqual({ table: "users", column: "id" });
    useAppStore.getState().setRowCount("users", 40);
    expect(useAppStore.getState().schema?.tables[0]?.rowCount).toBe(40);
    expect(useAppStore.getState().rawSchema?.tables[0]?.rowCount).toBe(2);
  });
});

describe("useAppStore queries, live sync, and practice", () => {
  beforeEach(resetStore);

  it("highlights a query against the loaded schema", () => {
    useAppStore.setState({ importMode: "sql", importText: BLOG_SQL });
    useAppStore.getState().applyImport();
    useAppStore.getState().setQueryText(
      "SELECT p.id FROM posts p JOIN users u ON u.id = p.user_id"
    );
    useAppStore.getState().runQueryHighlight();
    const highlight = useAppStore.getState().queryHighlight;
    expect(highlight?.ok).toBe(true);
    expect(highlight?.tables.sort()).toEqual(["posts", "users"]);
    useAppStore.getState().clearQueryHighlight();
    expect(useAppStore.getState().queryHighlight).toBeNull();
  });

  it("saves, loads, duplicates, and exports queries", () => {
    const model = newEmptyQueryModel({ name: "Emails" });
    model.select = [{ k: "col", table: "u", column: "email" }];
    useAppStore.getState().setBuilderModel(model);
    expect(useAppStore.getState().queryText).toContain("email");
    useAppStore.getState().saveCurrentQuery();
    const id = useAppStore.getState().activeQueryId;
    expect(id).toBeTruthy();
    useAppStore.getState().duplicateSavedQuery(id!);
    expect(useAppStore.getState().savedQueries).toHaveLength(2);
    expect(useAppStore.getState().exportSavedQueriesAsJson()).toContain("Emails");
    useAppStore.getState().deleteSavedQuery(id!);
    expect(useAppStore.getState().savedQueries).toHaveLength(1);
  });

  it("applies a live JSON snapshot and clamps live settings", () => {
    useAppStore.getState().setLiveIntervalMs(50);
    useAppStore.getState().setLiveBridgeBase("http://127.0.0.1:4176/");
    expect(useAppStore.getState().liveIntervalMs).toBe(200);
    expect(useAppStore.getState().liveBridgeBase).toBe("http://127.0.0.1:4176");
    useAppStore.getState().reconcileLiveSchema(usersJson);
    expect(useAppStore.getState().schema?.name).toBe("blog");
    expect(useAppStore.getState().importMode).toBe("json");
    expect(useAppStore.getState().schemaDirty).toBe(false);
  });

  it("records practice progress and answers", () => {
    useAppStore.getState().setPracticeStep("joins", "joins-step-1", "passed");
    useAppStore.getState().setPracticeAnswer("joins", "joins-step-1", "SELECT 1");
    expect(useAppStore.getState().practiceProgress.joins?.["joins-step-1"]).toBe("passed");
    expect(useAppStore.getState().practiceAnswers.joins?.["joins-step-1"]).toBe("SELECT 1");
  });
});
